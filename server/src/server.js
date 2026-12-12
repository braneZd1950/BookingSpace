import app from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import env from './config/env.js';
import { assertProductionReady } from './config/productionGuard.js';
import { startMembershipExpireScheduler } from './jobs/expireMemberships.js';
import { verifyMail } from './utils/mail.js';

let server;
let membershipExpireJob;

async function start() {
  const readiness = assertProductionReady(env);
  for (const warning of readiness.warnings) {
    console.warn(`[production] ${warning}`);
  }

  await connectDb();
  const mail = await verifyMail();
  console.log(`[mail] ${mail.message}`);

  const expireEnabled = env.nodeEnv === 'production'
    || process.env.ENABLE_MEMBERSHIP_EXPIRE_JOB === '1';
  membershipExpireJob = startMembershipExpireScheduler({ enabled: expireEnabled });

  server = app.listen(env.port, () => {
    console.log(`API listening on port ${env.port} (${env.nodeEnv})`);
  });

  server.on('error', (error) => {
    if (error?.code === 'EADDRINUSE') {
      console.error(`Port ${env.port} je zauzet. Zaustavite drugi proces ili postavite PORT u .env`);
      process.exit(1);
    }
    throw error;
  });
}

async function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  membershipExpireJob?.stop?.();

  if (!server) {
    await disconnectDb();
    process.exit(0);
  }

  server.close(async () => {
    await disconnectDb();
    process.exit(0);
  });
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

start().catch((error) => {
  console.error('Failed to start API');
  console.error(error.message);
  process.exit(1);
});
