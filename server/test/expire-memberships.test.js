import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { after, before, test } from 'node:test';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = randomBytes(32).toString('base64url');
process.env.CLIENT_ORIGIN = 'http://localhost:5173';
process.env.SMTP_HOST = '';

const memory = await MongoMemoryServer.create();
process.env.MONGO_URI = memory.getUri();

const { connectDb, disconnectDb } = await import('../src/config/db.js');
const { default: Membership } = await import('../src/models/Membership.js');
const { default: MembershipPlan } = await import('../src/models/MembershipPlan.js');
const { default: Tenant } = await import('../src/models/Tenant.js');
const { default: User } = await import('../src/models/User.js');
const { expireMemberships } = await import('../src/jobs/expireMemberships.js');

before(async () => {
  await connectDb();
});

after(async () => {
  await disconnectDb();
  await memory.stop();
});

test('expireMemberships flips past-due ACTIVE packs to EXPIRED', async () => {
  const stamp = Date.now();
  const owner = await User.create({
    name: 'Exp Owner',
    email: `exp-owner-${stamp}@example.com`,
    passwordHash: 'x',
    role: 'BUSINESS_OWNER',
  });
  const member = await User.create({
    name: 'Exp Member',
    email: `exp-member-${stamp}@example.com`,
    passwordHash: 'x',
    role: 'CUSTOMER',
  });
  const tenant = await Tenant.create({
    name: `Exp Studio ${stamp}`,
    slug: `exp-${stamp}`,
    ownerId: owner._id,
    niche: 'fitness',
  });
  const plan = await MembershipPlan.create({
    tenantId: tenant._id,
    name: 'Month',
    price: 0,
    validityDays: 30,
    sessionsIncluded: 5,
  });

  const expired = await Membership.create({
    code: `EXP-${stamp}-1`,
    tenantId: tenant._id,
    userId: member._id,
    membershipPlanId: plan._id,
    validFrom: '2020-01-01',
    validUntil: '2020-01-31',
    sessionsIncluded: 5,
    sessionsUsed: 0,
    status: 'ACTIVE',
  });
  const current = await Membership.create({
    code: `EXP-${stamp}-2`,
    tenantId: tenant._id,
    userId: member._id,
    membershipPlanId: plan._id,
    validFrom: '2099-01-01',
    validUntil: '2099-12-31',
    sessionsIncluded: 5,
    sessionsUsed: 0,
    status: 'ACTIVE',
  });

  const summary = await expireMemberships({ today: '2026-12-13' });
  assert.ok(summary.modified >= 1);

  const refreshedExpired = await Membership.findById(expired._id);
  const refreshedCurrent = await Membership.findById(current._id);
  assert.equal(refreshedExpired.status, 'EXPIRED');
  assert.equal(refreshedCurrent.status, 'ACTIVE');
});
