/**
 * CLI: mark past-due ACTIVE memberships as EXPIRED.
 * Usage: npm --prefix server run memberships:expire
 */
import { connectDb, disconnectDb } from '../src/config/db.js';
import { expireMemberships } from '../src/jobs/expireMemberships.js';

await connectDb();
try {
  const summary = await expireMemberships();
  console.log(JSON.stringify(summary));
} finally {
  await disconnectDb();
}
