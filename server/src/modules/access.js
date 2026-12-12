import mongoose from 'mongoose';
import TenantUser from '../models/TenantUser.js';
import { trackUsage } from '../utils/analytics.js';
import { HttpError } from '../utils/httpError.js';

export const MANAGE_ROLES = ['BUSINESS_OWNER', 'STAFF'];

/**
 * @param {object} user
 * @param {string} tenantId
 * @param {string[]} [roles]
 * @param {{ path?: string }} [meta]
 */
export async function requireMember(user, tenantId, roles = [], meta = {}) {
  if (!mongoose.isValidObjectId(tenantId)) {
    throw new HttpError(400, 'Invalid id', { code: 'INVALID_ID' });
  }

  if (user.role === 'ADMIN') {
    if (!meta.skipAdminAudit) {
      const path = String(meta.path || '').trim() || 'requireMember';
      trackUsage({
        type: 'admin_tenant_access',
        userId: user._id,
        tenantId,
        role: 'ADMIN',
        path: path.slice(0, 200),
      });
    }
    return { tenantId, userId: user._id, role: 'ADMIN' };
  }

  const access = await TenantUser.findOne({
    tenantId,
    userId: user._id,
    status: 'ACTIVE',
  });

  if (!access || (roles.length > 0 && !roles.includes(access.role))) {
    throw new HttpError(403, 'Forbidden', { code: 'FORBIDDEN' });
  }

  return access;
}

/**
 * Ensure target user is already linked to the tenant before binding payments/bookings.
 * Returns 404 (not 403) to avoid cross-tenant user existence leaks.
 */
export async function assertTenantLinkedUser(
  tenantId,
  userId,
  { statuses = ['ACTIVE'] } = {},
) {
  if (!mongoose.isValidObjectId(tenantId) || !mongoose.isValidObjectId(userId)) {
    throw new HttpError(400, 'Invalid id', { code: 'INVALID_ID' });
  }

  const link = await TenantUser.findOne({
    tenantId,
    userId,
    status: { $in: statuses },
  }).select('_id role status');

  if (!link) {
    throw new HttpError(404, 'Not found', { code: 'NOT_FOUND' });
  }

  return link;
}

export function requireTenantRole(...roles) {
  return async (req, res, next) => {
    try {
      const path = `${req.method} ${req.baseUrl || ''}${req.route?.path || req.path || ''}`
        .replace(/\/+/g, '/')
        .slice(0, 200);
      req.tenantAccess = await requireMember(req.user, req.params.tenantId, roles, { path });
      next();
    } catch (error) {
      next(error);
    }
  };
}
