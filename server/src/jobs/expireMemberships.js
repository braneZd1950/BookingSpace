import Membership from '../models/Membership.js';
import { zonedNow } from '../utils/time.js';

/**
 * Mark ACTIVE memberships past validUntil as EXPIRED.
 * Date comparison uses Europe/Zagreb calendar day by default (platform TZ).
 * @param {{ today?: string, timezone?: string }} [opts]
 * @returns {Promise<{ matched: number, modified: number, today: string }>}
 */
export async function expireMemberships(opts = {}) {
  const today = opts.today
    || zonedNow(opts.timezone || 'Europe/Zagreb').date;

  const result = await Membership.updateMany(
    {
      status: 'ACTIVE',
      validUntil: { $lt: today },
    },
    {
      $set: { status: 'EXPIRED' },
    },
  );

  return {
    today,
    matched: result.matchedCount ?? result.n ?? 0,
    modified: result.modifiedCount ?? result.nModified ?? 0,
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Run once soon after boot, then daily. No-op in test unless forced.
 */
export function startMembershipExpireScheduler({
  enabled = true,
  runImmediately = true,
  intervalMs = DAY_MS,
  log = console,
} = {}) {
  if (!enabled) return { stop() {} };

  let timer = null;
  const tick = async () => {
    try {
      const summary = await expireMemberships();
      if (summary.modified > 0) {
        const line = `[jobs] expireMemberships: ${summary.modified} marked EXPIRED (today=${summary.today})`;
        if (typeof log.info === 'function') log.info(line);
        else log.log(line);
      }
    } catch (error) {
      const errLine = error?.message || error;
      if (typeof log.error === 'function') log.error('[jobs] expireMemberships failed:', errLine);
      else console.error('[jobs] expireMemberships failed:', errLine);
    }
  };

  if (runImmediately) void tick();
  timer = setInterval(() => { void tick(); }, intervalMs);
  if (typeof timer.unref === 'function') timer.unref();

  return {
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
