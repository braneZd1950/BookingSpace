import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * Phase 3 security controls: password policy, per-email lockout, ADMIN audit.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(32).toString('base64url');
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.SMTP_HOST = '';
process.env.SMTP_USER = '';
process.env.SMTP_PASS = '';
process.env.EMAIL_FROM = '';
process.env.ADMIN_EMAIL_BOOTSTRAP = 'false';
process.env.EXPORT_SEAL_SECRET = randomBytes(32).toString('base64url');

const memory = await MongoMemoryServer.create();
process.env.MONGO_URI = memory.getUri();

const { default: app } = await import('../src/app.js');
const { connectDb, disconnectDb } = await import('../src/config/db.js');
const { default: User } = await import('../src/models/User.js');
const { default: UsageEvent } = await import('../src/models/UsageEvent.js');
const { signAccessToken } = await import('../src/utils/token.js');
const {
  assertEmailAttemptsAllowed,
  recordEmailAttemptFailure,
  resetEmailAttemptsForTests,
} = await import('../src/utils/authAttemptLimiter.js');
const { isStrongPassword } = await import('../src/utils/password.js');
const { HttpError } = await import('../src/utils/httpError.js');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

let server;
let baseUrl;

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: Object.keys(headers).length ? headers : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let parsed = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }
  return { status: response.status, body: parsed };
}

before(async () => {
  await connectDb();
  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await disconnectDb();
  await memory.stop();
});

test('password policy rejects weak register passwords', async () => {
  assert.equal(isStrongPassword('short'), false);
  assert.equal(isStrongPassword('lozinka1234'), false);
  assert.equal(isStrongPassword('Lozinka'), false);
  assert.equal(isStrongPassword('Lozinka1'), true);
  assert.equal(isStrongPassword('SecurePass1!'), true);

  const weak = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Weak',
      email: `weak-${Date.now()}@example.com`,
      password: 'lozinka1234',
      role: 'CUSTOMER',
    },
  });
  assert.equal(weak.status, 400);

  const accepted = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Ok Policy',
      email: `ok-policy-${Date.now()}@example.com`,
      password: 'Lozinka1',
      role: 'CUSTOMER',
    },
  });
  assert.equal(accepted.status, 201, JSON.stringify(accepted.body));
});

test('per-email attempt limiter trips after 8 failures', () => {
  resetEmailAttemptsForTests();
  const email = `lock-${Date.now()}@example.com`;
  for (let i = 0; i < 8; i += 1) {
    assertEmailAttemptsAllowed(email);
    recordEmailAttemptFailure(email);
  }
  assert.throws(
    () => assertEmailAttemptsAllowed(email),
    (error) => error instanceof HttpError && error.status === 429,
  );
  resetEmailAttemptsForTests();
});

test('login returns 429 after repeated failures for same email', async () => {
  resetEmailAttemptsForTests();
  const stamp = Date.now();
  const email = `flood-${stamp}@example.com`;
  const reg = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Flood Target',
      email,
      password: 'SecurePass1!',
      role: 'CUSTOMER',
    },
  });
  assert.equal(reg.status, 201);

  let last = null;
  for (let i = 0; i < 8; i += 1) {
    last = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'Wrong-Pass-999!' },
    });
    assert.equal(last.status, 401, `attempt ${i + 1}`);
  }

  const locked = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'Wrong-Pass-999!' },
  });
  assert.equal(locked.status, 429);
  assert.equal(locked.body?.code, 'TOO_MANY_REQUESTS');
  resetEmailAttemptsForTests();
});

test('ADMIN tenant access writes usage event', async () => {
  const stamp = Date.now();
  const ownerReg = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Owner Audit',
      email: `owner-audit-${stamp}@example.com`,
      password: 'SecurePass1!',
      role: 'BUSINESS_OWNER',
    },
  });
  assert.equal(ownerReg.status, 201);

  const tenant = await request('/api/tenants', {
    method: 'POST',
    token: ownerReg.body.token,
    body: { name: `Audit Studio ${stamp}`, niche: 'fitness' },
  });
  assert.equal(tenant.status, 201);
  const tenantId = tenant.body.tenant.id;

  const admin = await User.create({
    name: 'Platform Admin',
    email: `admin-audit-${stamp}@example.com`,
    passwordHash: 'x',
    role: 'ADMIN',
    tokenVersion: 0,
  });
  const adminToken = signAccessToken(admin);

  const before = await UsageEvent.countDocuments({
    type: 'admin_tenant_access',
    tenantId,
    userId: admin._id,
  });

  const services = await request(`/api/tenants/${tenantId}/services`, {
    token: adminToken,
  });
  assert.equal(services.status, 200);

  let found = 0;
  for (let i = 0; i < 20; i += 1) {
    found = await UsageEvent.countDocuments({
      type: 'admin_tenant_access',
      tenantId,
      userId: admin._id,
    });
    if (found > before) break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.ok(found > before, 'expected admin_tenant_access usage event');

  const event = await UsageEvent.findOne({
    type: 'admin_tenant_access',
    tenantId,
    userId: admin._id,
  }).sort({ createdAt: -1 });
  assert.equal(event.role, 'ADMIN');
  assert.ok(String(event.path || '').length > 0);
  assert.match(String(event.path), /GET|requireMember/);
});

test('E2E_DISABLE_RATE_LIMIT is ignored in production source path', () => {
  const src = readFileSync(join(root, 'src/middleware/rateLimit.js'), 'utf8');
  assert.match(src, /E2E_DISABLE_RATE_LIMIT === '1'/);
  assert.match(src, /NODE_ENV !== 'production'/);
  assert.match(src, /Never honour E2E_DISABLE_RATE_LIMIT in production/);
});
