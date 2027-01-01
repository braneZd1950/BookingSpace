import Tenant from '../models/Tenant.js';
import { HttpError } from './httpError.js';

/** Member-facing and public tenant reads must ignore deactivated businesses. */
export async function findActiveTenant(tenantId, select) {
  const query = Tenant.findOne({ _id: tenantId, active: true });
  if (select) query.select(select);
  return query;
}

export async function requireActiveTenant(tenantId, select) {
  const tenant = await findActiveTenant(tenantId, select);
  if (!tenant) throw new HttpError(404, 'Not found', { code: 'NOT_FOUND' });
  return tenant;
}
