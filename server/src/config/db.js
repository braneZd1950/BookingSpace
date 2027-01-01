import mongoose from 'mongoose';
import env from './env.js';

// Do NOT enable global sanitizeFilter — it wraps intentional operators like
// date: { $gte/$lte }. User-controlled scalars are constrained with $eq at call sites
// and Express query parser is set to "simple".

/**
 * Mongoose 9 / MongoDB driver 7 default retryWrites=true.
 * Standalone servers (mongodb-memory-server, local mongod) reject that.
 * Atlas mongodb+srv keeps driver default (retryWrites on).
 */
export function normalizeMongoUri(uri) {
  try {
    const parsed = new URL(String(uri || ''));
    if (parsed.searchParams.has('retryWrites')) return parsed.toString();
    if (parsed.protocol !== 'mongodb+srv:') {
      parsed.searchParams.set('retryWrites', 'false');
    }
    return parsed.toString();
  } catch {
    return uri;
  }
}

export async function connectDb() {
  // Production: never auto-build indexes on boot (use `npm --prefix server run db:sync-indexes`).
  if (env.nodeEnv === 'production') {
    mongoose.set('autoIndex', false);
  }

  await mongoose.connect(normalizeMongoUri(env.mongoUri), {
    serverSelectionTimeoutMS: 10000,
    autoIndex: env.nodeEnv !== 'production',
    maxPoolSize: Number(process.env.MONGO_MAX_POOL_SIZE || 20),
  });

  const { host, name } = mongoose.connection;
  console.log(`MongoDB connected: ${host}/${name}`);
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
