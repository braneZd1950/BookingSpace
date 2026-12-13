import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { trackUsage } from './analytics.js';
import { HttpError } from './httpError.js';

/**
 * Re-verify the caller's password before destructive platform actions
 * (role changes, full archive export). Never log the password.
 *
 * @param {object} actor - req.user (must have _id)
 * @param {unknown} confirmPassword - plaintext from body
 * @param {{ action: string }} meta - short action id for audit path
 */
export async function assertStepUpPassword(actor, confirmPassword, meta = {}) {
  const action = String(meta.action || 'step_up').slice(0, 80);
  const password = typeof confirmPassword === 'string' ? confirmPassword : '';

  if (!password) {
    throw new HttpError(401, 'Password confirmation required', {
      code: 'STEP_UP_REQUIRED',
    });
  }

  if (!actor?._id) {
    throw new HttpError(401, 'Unauthorized', { code: 'UNAUTHORIZED' });
  }

  const user = await User.findById(actor._id).select('+passwordHash role');
  if (!user) {
    throw new HttpError(401, 'Unauthorized', { code: 'UNAUTHORIZED' });
  }

  if (!user.passwordHash) {
    throw new HttpError(403, 'Password step-up unavailable for this account', {
      code: 'STEP_UP_UNAVAILABLE',
    });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    throw new HttpError(401, 'Password confirmation failed', {
      code: 'STEP_UP_FAILED',
    });
  }

  trackUsage({
    type: 'admin_step_up',
    userId: user._id,
    role: user.role,
    path: action.slice(0, 200),
  });
}
