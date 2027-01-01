import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { addDays, zonedNow } from '../src/utils/time.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(32).toString('base64url');
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.SMTP_HOST = '';
process.env.ADMIN_EMAIL_BOOTSTRAP = 'false';
process.env.EXPORT_SEAL_SECRET = randomBytes(32).toString('base64url');

const repl = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
process.env.MONGO_URI = repl.getUri();

const { default: app } = await import('../src/app.js');
const { connectDb, disconnectDb } = await import('../src/config/db.js');
const { default: Booking } = await import('../src/models/Booking.js');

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
  if (server) await new Promise((resolve) => server.close(resolve));
  await disconnectDb();
  await repl.stop();
});

test('replica set: concurrent last-seat bookings do not oversell', { timeout: 180000 }, async () => {
  const ownerReg = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Repl Owner',
      email: `repl-owner-${stamp}@example.com`,
      password: 'SecurePass1!',
      role: 'BUSINESS_OWNER',
    },
  });
  assert.equal(ownerReg.status, 201, JSON.stringify(ownerReg.body));
  const ownerToken = ownerReg.body.token;
  await request('/api/consent', {
    method: 'POST',
    token: ownerToken,
    body: { action: 'accept', version: '2026-10-13', source: 'settings' },
  });

  const tenantRes = await request('/api/tenants', {
    method: 'POST',
    token: ownerToken,
    body: { name: `Repl Studio ${stamp}`, niche: 'fitness' },
  });
  assert.equal(tenantRes.status, 201, JSON.stringify(tenantRes.body));
  const tenantId = tenantRes.body.tenant.id;
  await request(`/api/tenants/${tenantId}`, {
    method: 'PATCH',
    token: ownerToken,
    body: {
      bookingSettings: {
        capacityModel: 'PER_SLOT',
        workingHours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
          day, closed: false, open: '08:00', close: '20:00',
        })),
      },
    },
  });
  const serviceRes = await request(`/api/tenants/${tenantId}/services`, {
    method: 'POST',
    token: ownerToken,
    body: {
      name: 'Last Seat',
      durationMinutes: 30,
      slotIntervalMinutes: 30,
      capacity: 1,
      price: 0,
      membershipRequired: true,
    },
  });
  assert.equal(serviceRes.status, 201, JSON.stringify(serviceRes.body));
  const serviceId = serviceRes.body.service.id;
  const planRes = await request(`/api/tenants/${tenantId}/membership-plans`, {
    method: 'POST',
    token: ownerToken,
    body: {
      name: 'Pack',
      price: 0,
      validityDays: 30,
      sessionsIncluded: 4,
      allowedServiceIds: [serviceId],
    },
  });
  assert.equal(planRes.status, 201);

  const members = [];
  for (let i = 0; i < 6; i += 1) {
    const email = `repl-m${i}-${stamp}@example.com`;
    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: { name: `Repl M${i}`, email, password: 'SecurePass1!', role: 'CUSTOMER' },
    });
    assert.equal(reg.status, 201);
    await request('/api/consent', {
      method: 'POST',
      token: reg.body.token,
      body: { action: 'accept', version: '2026-10-13', source: 'settings' },
    });
    const membership = await request(`/api/tenants/${tenantId}/memberships`, {
      method: 'POST',
      token: ownerToken,
      body: {
        membershipPlanId: planRes.body.plan.id,
        method: 'CASH',
        customer: { name: `Repl M${i}`, email },
      },
    });
    assert.equal(membership.status, 201, JSON.stringify(membership.body));
    members.push(reg.body.token);
  }

  const visitDate = addDays(zonedNow('Europe/Zagreb').date, 2);
  const publicProfile = await request(`/api/tenants/${tenantRes.body.tenant.slug}/public`);
  const staffId = publicProfile.body.tenant?.trainers?.[0]?.id;
  const results = await Promise.all(members.map((token) => request('/api/bookings', {
    method: 'POST',
    token,
    body: {
      serviceId,
      date: visitDate,
      startTime: '10:00',
      staffId,
    },
  })));
  const created = results.filter((row) => row.status === 201);
  const confirmed = await Booking.countDocuments({
    tenantId,
    serviceId,
    date: visitDate,
    startTime: '10:00',
    status: 'CONFIRMED',
  });
  assert.equal(created.length, 1, JSON.stringify(results.map((row) => row.status)));
  assert.equal(confirmed, 1);

  const bookingId = created[0].body.booking.id;
  const winnerToken = members[results.findIndex((row) => row.status === 201)];
  const cancels = await Promise.all([
    request(`/api/bookings/${bookingId}/cancel`, { method: 'PATCH', token: winnerToken }),
    request(`/api/bookings/${bookingId}/cancel`, { method: 'PATCH', token: winnerToken }),
  ]);
  const cancelOk = cancels.filter((row) => row.status === 200);
  assert.equal(cancelOk.length, 1, JSON.stringify(cancels.map((row) => row.status)));
});
