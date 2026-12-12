/**
 * Explicit index sync for production (autoIndex is off in prod).
 * Usage: npm --prefix server run db:sync-indexes
 *
 * Loads all models then calls syncIndexes on each.
 */
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from '../src/config/db.js';

await import('../src/models/User.js');
await import('../src/models/Tenant.js');
await import('../src/models/TenantUser.js');
await import('../src/models/Service.js');
await import('../src/models/Membership.js');
await import('../src/models/MembershipPlan.js');
await import('../src/models/Booking.js');
await import('../src/models/Payment.js');
await import('../src/models/OnlineWorkout.js');
await import('../src/models/OnlineWatch.js');
await import('../src/models/UsageEvent.js');
await import('../src/models/PushSubscription.js');
await import('../src/models/ConsentEvent.js');
await import('../src/models/StaffNotification.js');

await connectDb();
try {
  const names = [];
  for (const name of mongoose.modelNames()) {
    const model = mongoose.model(name);
    await model.syncIndexes();
    names.push(name);
  }
  console.log(JSON.stringify({ ok: true, models: names }));
} finally {
  await disconnectDb();
}
