import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * Phase 9 — ADMIN / platform step-up password for destructive actions.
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

async function createAdmin(stamp) {
  const password = 'SecurePass1!';
  const email = `admin-step-${stamp}@example.com`;
  const reg = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Step-up Admin',
      email,
      password,
      role: 'CUSTOMER',
    },
  });
  assert.equal(reg.status, 201);
  await User.updateOne({ email }, { $set: { role: 'ADMIN' } });
  const admin = await User.findOne({ email });
  assert.ok(admin);
  return { admin, password, token: signAccessToken(admin) };
}

test('platform staff create requires step-up password', async () => {
  const stamp = Date.now();
  const { token } = await createAdmin(stamp);

  const missing = await request('/api/platform/staff', {
    method: 'POST',
    token,
    body: {
      name: 'Op Missing',
      email: `op-missing-${stamp}@example.com`,
    },
  });
  assert.equal(missing.status, 400);

  const wrong = await request('/api/platform/staff', {
    method: 'POST',
    token,
    body: {
      name: 'Op Wrong',
      email: `op-wrong-${stamp}@example.com`,
      confirmPassword: 'Wrong-Pass-999!',
    },
  });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body?.code, 'STEP_UP_FAILED');
});

test('platform staff create succeeds with correct step-up and writes audit', async () => {
  const stamp = Date.now() + 1;
  const { admin, password, token } = await createAdmin(stamp);

  const created = await request('/api/platform/staff', {
    method: 'POST',
    token,
    body: {
      name: 'Op Ok',
      email: `op-ok-${stamp}@example.com`,
      confirmPassword: password,
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body?.staff?.role, 'PLATFORM_STAFF');

  let found = 0;
  for (let i = 0; i < 20; i += 1) {
    found = await UsageEvent.countDocuments({
      type: 'admin_step_up',
      userId: admin._id,
    });
    if (found > 0) break;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  assert.ok(found > 0, 'expected admin_step_up usage event');
});

test('platform export seal requires step-up password', async () => {
  const stamp = Date.now() + 2;
  const { password, token } = await createAdmin(stamp);
  const contentHash = createHash('sha256').update(`seal-${stamp}`).digest('hex');

  const missing = await request('/api/analytics/platform/exports/seal', {
    method: 'POST',
    token,
    body: {
      documentId: `doc-${stamp}-abcdefgh`,
      contentHash,
    },
  });
  assert.equal(missing.status, 400);

  const ok = await request('/api/analytics/platform/exports/seal', {
    method: 'POST',
    token,
    body: {
      documentId: `doc-${stamp}-ijklmnop`,
      contentHash,
      confirmPassword: password,
      title: 'Test',
    },
  });
  assert.equal(ok.status, 200);
  assert.ok(ok.body?.seal);
});
