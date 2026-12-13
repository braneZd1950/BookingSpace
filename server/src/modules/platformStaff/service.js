import bcrypt from 'bcryptjs';
import User from '../../models/User.js';
import { isPlatformSuperAdmin } from '../../utils/analytics.js';
import { HttpError } from '../../utils/httpError.js';
import { sendPlatformStaffInviteEmail } from '../../utils/mail.js';
import { generateMemberPassword, isStrongPassword } from '../../utils/password.js';
import { assertStepUpPassword } from '../../utils/stepUpPassword.js';

const BCRYPT_ROUNDS = 12;

function requireSuper(actor) {
  if (!isPlatformSuperAdmin(actor)) {
    throw new HttpError(403, 'Forbidden', { code: 'FORBIDDEN' });
  }
}

function toStaff(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function listPlatformStaff(actor) {
  requireSuper(actor);
  const rows = await User.find({
    role: { $in: ['ADMIN', 'PLATFORM_STAFF'] },
  })
    .sort({ role: 1, name: 1 })
    .select('name email phone role createdAt updatedAt')
    .lean();

  return {
    staff: rows.map(toStaff),
    summary: {
      total: rows.length,
      admins: rows.filter((row) => row.role === 'ADMIN').length,
      operators: rows.filter((row) => row.role === 'PLATFORM_STAFF').length,
    },
  };
}

export async function createPlatformStaff(actor, input) {
  requireSuper(actor);
  await assertStepUpPassword(actor, input.confirmPassword, {
    action: 'POST /platform/staff',
  });

  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const phone = input.phone?.trim() || undefined;
  let temporaryPassword = null;
  let password = input.password?.trim() || '';

  if (password && !isStrongPassword(password)) {
    throw new HttpError(400, 'Password too weak', { code: 'WEAK_PASSWORD' });
  }

  const existing = await User.findOne({ email: { $eq: String(email) } })
    .select('+passwordHash name email phone role');
  if (existing) {
    if (existing.role === 'ADMIN') {
      throw new HttpError(409, 'Cannot change super admin via API', { code: 'IS_SUPER_ADMIN' });
    }
    if (existing.role === 'PLATFORM_STAFF') {
      throw new HttpError(409, 'Already platform staff', { code: 'STAFF_EXISTS' });
    }
    if (existing.role === 'BUSINESS_OWNER') {
      throw new HttpError(409, 'Email belongs to a studio owner', { code: 'EMAIL_IS_OWNER' });
    }
    if (existing.role === 'STAFF') {
      throw new HttpError(409, 'Email belongs to studio staff', { code: 'EMAIL_IS_STUDIO_STAFF' });
    }

    existing.role = 'PLATFORM_STAFF';
    existing.name = name || existing.name;
    if (phone !== undefined) existing.phone = phone;
    if (password) {
      existing.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      existing.passwordResetTokenHash = undefined;
      existing.passwordResetExpires = undefined;
    }
    // Invalidate any pre-promotion customer JWT (role lives in DB, not in the token).
    existing.tokenVersion = Number(existing.tokenVersion || 0) + 1;
    await existing.save();
    return {
      staff: toStaff(existing),
      accountCreated: false,
      inviteSent: false,
    };
  }

  if (!password) {
    temporaryPassword = generateMemberPassword();
    password = temporaryPassword;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const created = await User.create({
    name,
    email,
    phone,
    passwordHash,
    role: 'PLATFORM_STAFF',
    privacyConsent: {
      accepted: true,
      version: 'platform-staff',
      acceptedAt: new Date(),
      source: 'admin',
    },
  });

  let inviteSent = false;
  if (temporaryPassword) {
    try {
      const mail = await sendPlatformStaffInviteEmail({
        to: email,
        memberName: name,
        password: temporaryPassword,
      });
      inviteSent = Boolean(mail.delivered);
    } catch (error) {
      console.error('[mail] Pozivnica platform djelatniku nije poslana:', error?.message || error);
    }
  }

  return {
    staff: toStaff(created),
    accountCreated: true,
    inviteSent,
    // Never return plaintext passwords in API responses.
  };
}

export async function updatePlatformStaff(actor, staffId, input) {
  requireSuper(actor);
  await assertStepUpPassword(actor, input.confirmPassword, {
    action: 'PATCH /platform/staff/:id',
  });

  const user = await User.findById(staffId);
  if (!user) throw new HttpError(404, 'Not found', { code: 'NOT_FOUND' });
  if (user.role === 'ADMIN') {
    throw new HttpError(403, 'Cannot edit super admin via API', { code: 'IS_SUPER_ADMIN' });
  }
  if (user.role !== 'PLATFORM_STAFF') {
    throw new HttpError(400, 'Not platform staff', { code: 'NOT_PLATFORM_STAFF' });
  }

  if (input.name !== undefined) user.name = input.name.trim();
  if (input.phone !== undefined) user.phone = input.phone.trim();
  if (input.password?.trim()) {
    if (!isStrongPassword(input.password.trim())) {
      throw new HttpError(400, 'Password too weak', { code: 'WEAK_PASSWORD' });
    }
    user.passwordHash = await bcrypt.hash(input.password.trim(), BCRYPT_ROUNDS);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  }
  await user.save();
  return { staff: toStaff(user) };
}

export async function removePlatformStaff(actor, staffId, input = {}) {
  requireSuper(actor);
  await assertStepUpPassword(actor, input.confirmPassword, {
    action: 'DELETE /platform/staff/:id',
  });

  if (String(actor._id) === String(staffId)) {
    throw new HttpError(400, 'Cannot remove yourself', { code: 'SELF_REMOVE' });
  }

  const user = await User.findById(staffId);
  if (!user) throw new HttpError(404, 'Not found', { code: 'NOT_FOUND' });
  if (user.role === 'ADMIN') {
    throw new HttpError(403, 'Cannot remove super admin via API', { code: 'IS_SUPER_ADMIN' });
  }
  if (user.role !== 'PLATFORM_STAFF') {
    throw new HttpError(400, 'Not platform staff', { code: 'NOT_PLATFORM_STAFF' });
  }

  user.role = 'CUSTOMER';
  user.tokenVersion = Number(user.tokenVersion || 0) + 1;
  await user.save();
  return { ok: true, staff: toStaff(user) };
}
