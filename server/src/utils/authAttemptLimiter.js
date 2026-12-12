import { createHash } from 'crypto';
import { HttpError } from './httpError.js';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

/** @type {Map<string, { count: number, resetAt: number }>} */
const attempts = new Map();

export function emailAttemptKey(email) {
  return createHash('sha256')
    .update(String(email || '').trim().toLowerCase())
    .digest('hex');
}

function pruneExpired(key, now = Date.now()) {
  const row = attempts.get(key);
  if (row && row.resetAt <= now) attempts.delete(key);
}

export function assertEmailAttemptsAllowed(email) {
  const key = emailAttemptKey(email);
  const now = Date.now();
  pruneExpired(key, now);
  const row = attempts.get(key);
  if (row && row.count >= MAX_FAILURES) {
    throw new HttpError(429, 'Too many attempts. Try again later.', {
      code: 'TOO_MANY_REQUESTS',
    });
  }
}

export function recordEmailAttemptFailure(email) {
  const key = emailAttemptKey(email);
  const now = Date.now();
  pruneExpired(key, now);
  const row = attempts.get(key);
  if (!row) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  row.count += 1;
}

export function clearEmailAttempts(email) {
  attempts.delete(emailAttemptKey(email));
}

/** Test-only helper. */
export function resetEmailAttemptsForTests() {
  attempts.clear();
}
