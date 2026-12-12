import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(32).toString('base64url');
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.SMTP_HOST = '';
process.env.SMTP_USER = '';
process.env.SMTP_PASS = '';
process.env.EMAIL_FROM = '';
process.env.EXPORT_SEAL_SECRET = randomBytes(32).toString('base64url');

const memory = await MongoMemoryServer.create();
process.env.MONGO_URI = memory.getUri();

const { default: app } = await import('../src/app.js');
const { connectDb, disconnectDb } = await import('../src/config/db.js');
const { default: Membership } = await import('../src/models/Membership.js');
const { default: MembershipPlan } = await import('../src/models/MembershipPlan.js');
const { default: OnlineWorkout } = await import('../src/models/OnlineWorkout.js');
const { default: TenantUser } = await import('../src/models/TenantUser.js');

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
  return { status: response.status, body: text ? JSON.parse(text) : null };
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

test('online play debits sessionsUsed once per membership+workout', async () => {
  const stamp = Date.now();
  const password = 'SecurePass1!';

  const owner = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Online Owner',
      email: `online-owner-${stamp}@example.com`,
      password,
      role: 'BUSINESS_OWNER',
    },
  });
  assert.equal(owner.status, 201);

  const tenantRes = await request('/api/tenants', {
    method: 'POST',
    token: owner.body.token,
    body: { name: `Online Studio ${stamp}`, niche: 'fitness' },
  });
  assert.equal(tenantRes.status, 201);
  const tenantId = tenantRes.body.tenant.id;

  const member = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Online Member',
      email: `online-member-${stamp}@example.com`,
      password,
      role: 'CUSTOMER',
    },
  });
  assert.equal(member.status, 201);

  await TenantUser.create({
    tenantId,
    userId: member.body.user.id,
    role: 'CUSTOMER',
    status: 'ACTIVE',
  });

  const plan = await MembershipPlan.create({
    tenantId,
    name: 'Online Pack',
    price: 0,
    validityDays: 30,
    sessionsIncluded: 2,
  });

  const membership = await Membership.create({
    code: `ONL-${stamp}`,
    tenantId,
    userId: member.body.user.id,
    membershipPlanId: plan._id,
    validFrom: '2020-01-01',
    validUntil: '2099-12-31',
    sessionsIncluded: 2,
    sessionsUsed: 0,
    status: 'ACTIVE',
  });

  const workout = await OnlineWorkout.create({
    tenantId,
    title: 'HIIT',
    description: '',
    videoUrl: 'https://example.com/video.mp4',
    durationMinutes: 20,
    price: 0,
    active: true,
    createdBy: owner.body.user.id,
  });

  const catalog = await request(`/api/tenants/${tenantId}/online/catalog`, {
    token: member.body.token,
  });
  assert.equal(catalog.status, 200);
  assert.equal(catalog.body.workouts[0].videoUrl, null);
  assert.equal(catalog.body.workouts[0].locked, false);

  const play1 = await request(`/api/tenants/${tenantId}/online/${workout._id}/play`, {
    method: 'POST',
    token: member.body.token,
  });
  assert.equal(play1.status, 200, JSON.stringify(play1.body));
  assert.equal(play1.body.debited, true);
  assert.ok(play1.body.workout.videoUrl);

  const afterFirst = await Membership.findById(membership._id);
  assert.equal(afterFirst.sessionsUsed, 1);

  const play2 = await request(`/api/tenants/${tenantId}/online/${workout._id}/play`, {
    method: 'POST',
    token: member.body.token,
  });
  assert.equal(play2.status, 200);
  assert.equal(play2.body.debited, false);

  const afterSecond = await Membership.findById(membership._id);
  assert.equal(afterSecond.sessionsUsed, 1);
});
