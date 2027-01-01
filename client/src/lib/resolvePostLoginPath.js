/**
 * Pure post-login destination helper — mirrors LoginPage openGuide /
 * openMemberStudio outcomes. Customers without a studio land on Otkrij.
 */
export function isOwnerRole(user) {
  if (!user) return false;
  return user.role === 'BUSINESS_OWNER'
    || user.platformAdmin === true
    || user.role === 'ADMIN'
    || user.role === 'PLATFORM_STAFF';
}

/**
 * @param {object|null|undefined} user
 * @param {{
 *   memberships?: Array<{ status?: string, tenant?: { slug?: string } }>,
 *   tenants?: Array<{ role?: string, tenant?: { slug?: string } }>,
 *   guideDone?: boolean,
 * }} [ctx]
 */
export function resolvePostLoginPath(user, ctx = {}) {
  if (!user) return '/login';

  if (user.platformAdmin || user.role === 'ADMIN' || user.role === 'PLATFORM_STAFF') {
    return '/admin';
  }

  if (user.role === 'BUSINESS_OWNER') {
    return ctx.guideDone === false ? '/postavljanje' : '/stranica';
  }

  const tenants = ctx.tenants || [];
  const staffLink = tenants.find((row) => row.role === 'STAFF' || row.role === 'BUSINESS_OWNER');
  if (user.role === 'STAFF' || staffLink?.role === 'STAFF') {
    return '/stranica';
  }

  const memberships = ctx.memberships || [];
  const active = memberships.find(
    (item) => item.status === 'ACTIVE' && item.tenant?.slug,
  );
  if (active?.tenant?.slug) return `/s/${active.tenant.slug}`;

  const customer = tenants.find((row) => row.role === 'CUSTOMER') || tenants[0];
  if (customer?.tenant?.slug) return `/s/${customer.tenant.slug}`;

  if (user.role === 'CUSTOMER') return '/otkrij';

  return '/login';
}
