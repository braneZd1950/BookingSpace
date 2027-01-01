import { createHash } from 'crypto';
import { HttpError } from './httpError.js';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

const MAX_KEYS = 20_000;

/** @type {Map<string, { count: number, resetAt: number }>} */
const attempts = new Map();
/** Separate from login failures so forgot-password cannot lock a correct login. */
const resetAttempts = new Map();

export function emailAttemptKey(email) {
  return createHash('sha256')
    .update(String(email || '').trim().toLowerCase())
    .digest('hex');
}

function pruneExpired(map, key, now = Date.now()) {
  const row = map.get(key);
  if (row && row.resetAt <= now) map.delete(key);
}

function pruneMap(map, now = Date.now()) {
  if (map.size < MAX_KEYS) return;
  for (const [key, row] of map) {
    if (row.resetAt <= now) map.delete(key);
  }
  if (map.size < MAX_KEYS) return;
  const overflow = map.size - MAX_KEYS + 1;
  let removed = 0;
  for (const key of map.keys()) {
    map.delete(key);
    removed += 1;
    if (removed >= overflow) break;
  }
}

function assertAllowed(map, email) {
  const key = emailAttemptKey(email);
  const now = Date.now();
  pruneExpired(map, key, now);
  const row = map.get(key);
  if (row && row.count >= MAX_FAILURES) {
    throw new HttpError(429, 'Too many attempts. Try again later.', {
      code: 'TOO_MANY_REQUESTS',
    });
  }
}

function recordFailure(map, email) {
  const key = emailAttemptKey(email);
  const now = Date.now();
  pruneExpired(map, key, now);
  pruneMap(map, now);
  const row = map.get(key);
  if (!row) {
    map.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  row.count += 1;
}

export function assertEmailAttemptsAllowed(email) {
  assertAllowed(attempts, email);
}

export function recordEmailAttemptFailure(email) {
  recordFailure(attempts, email);
}

export function clearEmailAttempts(email) {
  attempts.delete(emailAttemptKey(email));
}

export function assertResetAttemptsAllowed(email) {
  assertAllowed(resetAttempts, email);
}

export function recordResetAttempt(email) {
  recordFailure(resetAttempts, email);
}

/** Test-only helper. */
export function resetEmailAttemptsForTests() {
  attempts.clear();
  resetAttempts.clear();
}
