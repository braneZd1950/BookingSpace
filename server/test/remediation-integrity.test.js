import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, describe, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';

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
const { default: Membership } = await import('../src/models/Membership.js');
const { default: Tenant } = await import('../src/models/Tenant.js');
const { addDays, zonedNow } = await import('../src/utils/time.js');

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

async function register(name, email, role = 'CUSTOMER') {
  const res = await request('/api/auth/register', {
    method: 'POST',
    body: { name, email, password: 'SecurePass1!', role },
  });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  await request('/api/consent', {
    method: 'POST',
    token: res.body.token,
    body: { action: 'accept', version: '2026-10-13', source: 'settings' },
  });
  return { token: res.body.token, user: res.body.user };
}

async function openStudio(owner, name) {
  const tenant = await request('/api/tenants', {
    method: 'POST',
    token: owner.token,
    body: { name, niche: 'fitness' },
  });
  assert.equal(tenant.status, 201, JSON.stringify(tenant.body));
  const tenantId = tenant.body.tenant.id;
  await request(`/api/tenants/${tenantId}`, {
    method: 'PATCH',
    token: owner.token,
    body: {
      bookingSettings: {
        capacityModel: 'PER_SLOT',
        workingHours: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
          day, closed: false, open: '08:00', close: '20:00',
        })),
      },
    },
  });
  const service = await request(`/api/tenants/${tenantId}/services`, {
    method: 'POST',
    token: owner.token,
    body: {
      name: 'Session',
      durationMinutes: 30,
      slotIntervalMinutes: 30,
      capacity: 2,
      price: 0,
      membershipRequired: true,
    },
  });
  assert.equal(service.status, 201, JSON.stringify(service.body));
  const plan = await request(`/api/tenants/${tenantId}/membership-plans`, {
    method: 'POST',
    token: owner.token,
    body: {
      name: 'Plan',
      price: 0,
      validityDays: 30,
      sessionsIncluded: 5,
      allowedServiceIds: [service.body.service.id],
    },
  });
  assert.equal(plan.status, 201, JSON.stringify(plan.body));
  return {
    tenant: tenant.body.tenant,
    service: service.body.service,
    plan: plan.body.plan,
  };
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

describe('audit remediation integrity', () => {
  test('owner cannot bind an unlinked user by ObjectId or read their email', async () => {
    const owner = await register('Bind Owner', `bind-owner-${stamp}@example.com`, 'BUSINESS_OWNER');
    const outsider = await register('Bind Outsider', `bind-out-${stamp}@example.com`);
    const studio = await openStudio(owner, `Bind Studio ${stamp}`);
    const bound = await request(`/api/tenants/${studio.tenant.id}/memberships`, {
      method: 'POST',
      token: owner.token,
      body: {
        userId: outsider.user.id,
        membershipPlanId: studio.plan.id,
        method: 'CASH',
      },
    });
    assert.equal(bound.status, 404, JSON.stringify(bound.body));
    const detail = await request(
      `/api/tenants/${studio.tenant.id}/customers/${outsider.user.id}`,
      { token: owner.token },
    );
    assert.equal(detail.status, 404);
    assert.equal(JSON.stringify(detail.body).includes(outsider.user.email), false);
  });

  test('duplicate ACTIVE memberships are rejected, including concurrent creates', async () => {
    const owner = await register('Dup Owner', `dup-owner-${stamp}@example.com`, 'BUSINESS_OWNER');
    const studio = await openStudio(owner, `Dup Studio ${stamp}`);
    const email = `dup-member-${stamp}@example.com`;
    const body = {
      membershipPlanId: studio.plan.id,
      method: 'CASH',
      customer: { name: 'Dup Member', email },
    };
    const [first, second] = await Promise.all([
      request(`/api/tenants/${studio.tenant.id}/memberships`, {
        method: 'POST', token: owner.token, body,
      }),
      request(`/api/tenants/${studio.tenant.id}/memberships`, {
        method: 'POST', token: owner.token, body,
      }),
    ]);
    const statuses = [first.status, second.status].sort();
    assert.deepEqual(statuses, [201, 409], JSON.stringify({ first: first.body, second: second.body }));
    const winner = first.status === 201 ? first : second;
    const active = await Membership.countDocuments({
      tenantId: studio.tenant.id,
      userId: winner.body.membership.user.id,
      status: 'ACTIVE',
    });
    assert.equal(active, 1);
  });

  test('public_contact blocks member self-booking and inactive tenant hides public data', async () => {
    const owner = await register('Vis Owner', `vis-owner-${stamp}@example.com`, 'BUSINESS_OWNER');
    const member = await register('Vis Member', `vis-member-${stamp}@example.com`);
    const studio = await openStudio(owner, `Vis Studio ${stamp}`);
    const membership = await request(`/api/tenants/${studio.tenant.id}/memberships`, {
      method: 'POST',
      token: owner.token,
      body: {
        membershipPlanId: studio.plan.id,
        method: 'CASH',
        customer: { name: member.user.name, email: member.user.email },
      },
    });
    assert.equal(membership.status, 201, JSON.stringify(membership.body));

    const contact = await request(`/api/tenants/${studio.tenant.id}`, {
      method: 'PATCH',
      token: owner.token,
      body: { discoverVisibility: 'public_contact' },
    });
    assert.equal(contact.status, 200, JSON.stringify(contact.body));

    const visitDate = addDays(zonedNow('Europe/Zagreb').date, 2);
    const publicProfile = await request(`/api/tenants/${studio.tenant.slug}/public`);
    const staffId = publicProfile.body.tenant?.trainers?.[0]?.id;
    const selfBook = await request('/api/bookings', {
      method: 'POST',
      token: member.token,
      body: {
        serviceId: studio.service.id,
        date: visitDate,
        startTime: '10:00',
        staffId,
      },
    });
    assert.equal(selfBook.status, 403, JSON.stringify(selfBook.body));
    assert.equal(selfBook.body.code, 'BOOKING_CONTACT_ONLY');

    await Tenant.updateOne({ _id: studio.tenant.id }, { $set: { active: false } });
    const hidden = await request(`/api/tenants/${studio.tenant.slug}/public`);
    assert.equal(hidden.status, 404);
    const catalog = await request(`/api/tenants/${studio.tenant.id}/online/catalog`);
    assert.equal(catalog.status, 404);
    const availability = await request(
      `/api/tenants/${studio.tenant.id}/services/${studio.service.id}/availability?date=${visitDate}`,
    );
    assert.equal(availability.status, 404);
  });

  test('platform lists cap page size', async () => {
    const { default: User } = await import('../src/models/User.js');
    const admin = await register('Plat Admin', `plat-admin-${stamp}@example.com`, 'BUSINESS_OWNER');
    await User.updateOne({ email: `plat-admin-${stamp}@example.com` }, { $set: { role: 'ADMIN' } });
    const login = await request('/api/auth/login', {
      method: 'POST',
      body: { email: `plat-admin-${stamp}@example.com`, password: 'SecurePass1!' },
    });
    assert.equal(login.status, 200, JSON.stringify(login.body));
    const tooBig = await request('/api/analytics/platform/studios?limit=1000&page=1', {
      token: login.body.token,
    });
    assert.equal(tooBig.status, 400);
    const studios = await request('/api/analytics/platform/studios?limit=100&page=1', {
      token: login.body.token,
    });
    assert.equal(studios.status, 200, JSON.stringify(studios.body));
    assert.ok(Array.isArray(studios.body.studios));
    assert.ok((studios.body.studios || []).length <= 100);
    assert.equal(studios.body.limit, 100);
    void admin;
  });
});
