import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { sanitizeAnalyticsPath, safeHttpsUrl } from '../../shared/safeUrl.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(32).toString('base64url');
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.SMTP_HOST = '';
process.env.ADMIN_EMAIL_BOOTSTRAP = 'false';
process.env.EXPORT_SEAL_SECRET = randomBytes(32).toString('base64url');

const memory = await MongoMemoryServer.create();
process.env.MONGO_URI = memory.getUri();

const { default: app } = await import('../src/app.js');
const { connectDb, disconnectDb } = await import('../src/config/db.js');
const { default: User } = await import('../src/models/User.js');
const { default: UsageEvent } = await import('../src/models/UsageEvent.js');
const { takeLastTestMail } = await import('../src/utils/mail.js');
const jwt = (await import('jsonwebtoken')).default;

let server;
let baseUrl;
const stamp = Date.now();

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
    try { parsed = JSON.parse(text); } catch { parsed = text; }
  }
  return { status: response.status, body: parsed };
}

before(async () => {
  await connectDb();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await disconnectDb();
  await memory.stop();
});

describe('audit remediation security', () => {
  test('analytics path drops reset and confirm tokens', async () => {
    assert.equal(
      sanitizeAnalyticsPath('/nova-lozinka?token=abc123secret'),
      '/nova-lozinka',
    );
    assert.equal(
      sanitizeAnalyticsPath('https://blizari.example/potvrda-emaila?token=abc123secret'),
      '/potvrda-emaila',
    );
    const tracked = await request('/api/analytics/events', {
      method: 'POST',
      body: { type: 'page_view', path: '/nova-lozinka?token=abc123secretvalue' },
    });
    assert.equal(tracked.status, 204);
    let stored = null;
    for (let i = 0; i < 20 && !stored; i += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      stored = await UsageEvent.findOne({ type: 'page_view', path: '/nova-lozinka' }).lean();
    }
    assert.equal(stored?.path, '/nova-lozinka');
    assert.equal(String(stored?.path || '').includes('token='), false);
  });

  test('mapsUrl accepts only https and public payload strips unsafe stored values', async () => {
    assert.equal(safeHttpsUrl('javascript:alert(1)'), '');
    assert.equal(safeHttpsUrl('http://maps.example/x'), '');
    const owner = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Maps Owner',
        email: `maps-${stamp}@example.com`,
        password: 'SecurePass1!',
        role: 'BUSINESS_OWNER',
      },
    });
    assert.equal(owner.status, 201);
    await User.updateOne(
      { email: `maps-${stamp}@example.com` },
      { $set: { emailVerifiedAt: new Date() }, $unset: { emailVerifyTokenHash: 1 } },
    );
    const tenant = await request('/api/tenants', {
      method: 'POST',
      token: owner.body.token,
      body: { name: `Maps Studio ${stamp}`, niche: 'fitness' },
    });
    assert.equal(tenant.status, 201, JSON.stringify(tenant.body));
    const tenantId = tenant.body.tenant?.id || tenant.body.id;

    for (const mapsUrl of ['javascript:alert(1)', 'data:text/html,hi', 'vbscript:x', 'file:///etc/passwd', 'http://example.com/map', 'not a url']) {
      const bad = await request(`/api/tenants/${tenantId}`, {
        method: 'PATCH',
        token: owner.body.token,
        body: { mapsUrl },
      });
      assert.equal(bad.status, 400, mapsUrl);
    }

    const ok = await request(`/api/tenants/${tenantId}`, {
      method: 'PATCH',
      token: owner.body.token,
      body: { mapsUrl: 'https://maps.google.com/?q=Zagreb' },
    });
    assert.equal(ok.status, 200, JSON.stringify(ok.body));

    const { default: Tenant } = await import('../src/models/Tenant.js');
    await Tenant.updateOne({ _id: tenantId }, { $set: { mapsUrl: 'javascript:alert(1)' } });
    const created = await request(`/api/tenants/${tenantId}`, { token: owner.body.token });
    const slug = created.body.tenant?.slug || tenant.body.tenant?.slug;
    const publicProfile = await request(`/api/tenants/${slug}/public`);
    assert.equal(publicProfile.status, 200);
    assert.equal(publicProfile.body.tenant?.mapsUrl || '', '');
  });

  test('unverified registration cannot create a studio', async () => {
    const owner = await request('/api/auth/register', {
      method: 'POST',
      body: {
        name: 'Unverified Owner',
        email: `unverified-${stamp}@example.com`,
        password: 'SecurePass1!',
        role: 'BUSINESS_OWNER',
      },
    });
    assert.equal(owner.status, 201);
    await User.updateOne(
      { email: `unverified-${stamp}@example.com` },
      { $unset: { emailVerifiedAt: 1 }, $set: { emailVerifyTokenHash: 'pending-test-hash' } },
    );
    const me = await request('/api/auth/me', { token: owner.body.token });
    assert.equal(me.body.user.emailVerified, false);
    const tenant = await request('/api/tenants', {
      method: 'POST',
      token: owner.body.token,
      body: { name: `Blocked Studio ${stamp}`, niche: 'fitness' },
    });
    assert.equal(tenant.status, 403);
    assert.equal(tenant.body.code, 'EMAIL_NOT_VERIFIED');
  });

  test('email change requires the current password and confirm does not mint a session', async () => {
    const email = `change-${stamp}@example.com`;
    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Change Me', email, password: 'SecurePass1!', role: 'CUSTOMER' },
    });
    const noPassword = await request('/api/auth/me', {
      method: 'PATCH',
      token: reg.body.token,
      body: { email: `next-${stamp}@example.com` },
    });
    assert.equal(noPassword.status, 401);

    const started = await request('/api/auth/me', {
      method: 'PATCH',
      token: reg.body.token,
      body: { email: `next-${stamp}@example.com`, currentPassword: 'SecurePass1!' },
    });
    assert.equal(started.status, 200, JSON.stringify(started.body));
    assert.equal(started.body.user.email, email);
  });

  test('forgot-password does not lock a correct login', async () => {
    const email = `reset-${stamp}@example.com`;
    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Reset Me', email, password: 'SecurePass1!', role: 'CUSTOMER' },
    });
    assert.equal(reg.status, 201);
    for (let i = 0; i < 8; i += 1) {
      const forgot = await request('/api/auth/forgot-password', {
        method: 'POST',
        body: { email },
      });
      assert.equal(forgot.status, 200);
    }
    const login = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'SecurePass1!' },
    });
    assert.equal(login.status, 200, JSON.stringify(login.body));
  });

  test('ready fails when the database is disconnected', async () => {
    const health = await request('/api/health');
    assert.equal(health.status, 200);
    const ready = await request('/api/ready');
    assert.equal(ready.status, 200);
    assert.equal(ready.body.ok, true);
    assert.equal('sentry' in ready.body, false);
    await disconnectDb();
    const down = await request('/api/ready');
    assert.equal(down.status, 503);
    assert.equal(down.body.ok, false);
    const live = await request('/api/health');
    assert.equal(live.status, 200);
    await connectDb();
  });

  test('password reset and email confirm tokens stay out of stored analytics', async () => {
    const email = `tok-${stamp}@example.com`;
    await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Token User', email, password: 'SecurePass1!', role: 'CUSTOMER' },
    });
    takeLastTestMail();
    await request('/api/auth/forgot-password', { method: 'POST', body: { email } });
    const mail = takeLastTestMail();
    const token = String(mail?.text || '').match(/token=([a-f0-9]+)/i)?.[1];
    assert.ok(token);
    const tracked = await request('/api/analytics/events', {
      method: 'POST',
      body: { type: 'page_view', path: `/nova-lozinka?token=${token}` },
    });
    assert.equal(tracked.status, 204);
    const leaked = await UsageEvent.findOne({ path: new RegExp(token) }).lean();
    assert.equal(leaked, null);
  });

  test('email change confirm replaces the address and does not return a session token', async () => {
    const email = `swap-${stamp}@example.com`;
    const next = `swap-next-${stamp}@example.com`;
    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Swap Me', email, password: 'SecurePass1!', role: 'CUSTOMER' },
    });
    takeLastTestMail();
    const started = await request('/api/auth/me', {
      method: 'PATCH',
      token: reg.body.token,
      body: { email: next, currentPassword: 'SecurePass1!' },
    });
    assert.equal(started.status, 200, JSON.stringify(started.body));
    const mail = takeLastTestMail();
    const token = String(mail?.text || '').match(/token=([a-f0-9]+)/i)?.[1];
    assert.ok(token);
    const confirmed = await request('/api/auth/email/confirm', {
      method: 'POST',
      body: { token },
    });
    assert.equal(confirmed.status, 200, JSON.stringify(confirmed.body));
    assert.equal(confirmed.body.token, undefined);
    const oldLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'SecurePass1!' },
    });
    assert.equal(oldLogin.status, 401);
    const newLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: next, password: 'SecurePass1!' },
    });
    assert.equal(newLogin.status, 200, JSON.stringify(newLogin.body));
  });

  test('password reset completes and invalidates the previous session', async () => {
    const email = `pwreset-${stamp}@example.com`;
    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Pw Reset', email, password: 'SecurePass1!', role: 'CUSTOMER' },
    });
    takeLastTestMail();
    await request('/api/auth/forgot-password', { method: 'POST', body: { email } });
    const mail = takeLastTestMail();
    const token = String(mail?.text || '').match(/token=([a-f0-9]+)/i)?.[1];
    assert.ok(token);
    const reset = await request('/api/auth/reset-password', {
      method: 'POST',
      body: { token, password: 'SecurePass2!' },
    });
    assert.equal(reset.status, 200, JSON.stringify(reset.body));
    const stale = await request('/api/auth/me', { token: reg.body.token });
    assert.equal(stale.status, 401);
    const login = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'SecurePass2!' },
    });
    assert.equal(login.status, 200);
  });

  test('google-only login does not reveal that the account exists', async () => {
    const email = `google-only-${stamp}@example.com`;
    await User.create({
      name: 'Google Only',
      email,
      googleId: `gid-${stamp}`,
      role: 'CUSTOMER',
      emailVerifiedAt: new Date(),
    });
    const login = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'SecurePass1!' },
    });
    assert.equal(login.status, 401);
    assert.equal(login.body.code, 'INVALID_CREDENTIALS');
  });

  test('JWT verify rejects HS384 tokens', async () => {
    const token = jwt.sign({ sub: 'abc', v: 0 }, process.env.JWT_SECRET, {
      algorithm: 'HS384',
      expiresIn: '1h',
    });
    const me = await request('/api/auth/me', { token });
    assert.equal(me.status, 401);
  });
});
