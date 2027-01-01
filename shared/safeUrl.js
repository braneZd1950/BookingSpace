/** URL helpers shared by the API and clients. Secrets must never travel in analytics paths. */

const SENSITIVE_QUERY = /^(token|access_token|refresh_token|id_token|code|password|secret|m)$/i;
const SENSITIVE_PATH = /^\/(nova-lozinka|potvrda-emaila|reset-password)(\/|$)/i;

/**
 * Keep a navigable https URL. Empty input stays empty.
 * Rejects javascript:, data:, vbscript:, file:, http:, and malformed values.
 */
export function safeHttpsUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return '';
  }
  if (parsed.protocol !== 'https:') return '';
  if (parsed.username || parsed.password) return '';
  return parsed.href;
}

export function isSafeHttpsUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return false;
  return safeHttpsUrl(raw) !== '';
}

/**
 * Analytics / logs: pathname only on secret-bearing routes, and never token query values.
 * @param {string} input pathname, path+search, or absolute URL
 */
export function sanitizeAnalyticsPath(input) {
  const raw = String(input || '').trim();
  if (!raw) return '/';

  let pathname = raw;
  let search = '';
  try {
    const parsed = raw.startsWith('http://') || raw.startsWith('https://')
      ? new URL(raw)
      : new URL(raw, 'https://blizari.invalid');
    pathname = parsed.pathname || '/';
    search = parsed.search || '';
  } catch {
    const q = raw.indexOf('?');
    pathname = (q >= 0 ? raw.slice(0, q) : raw) || '/';
    search = q >= 0 ? raw.slice(q) : '';
  }

  if (!pathname.startsWith('/')) pathname = `/${pathname}`;

  if (SENSITIVE_PATH.test(pathname) || /(?:\?|&)(token|access_token|refresh_token|id_token|m)=/i.test(search)) {
    return pathname.slice(0, 200);
  }

  if (!search) return pathname.slice(0, 200);

  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  for (const key of [...params.keys()]) {
    if (SENSITIVE_QUERY.test(key)) params.delete(key);
  }
  const kept = params.toString();
  const path = kept ? `${pathname}?${kept}` : pathname;
  return path.slice(0, 200);
}

export function stripSensitiveSearch(search) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  for (const key of [...params.keys()]) {
    if (SENSITIVE_QUERY.test(key)) params.delete(key);
  }
  const kept = params.toString();
  return kept ? `?${kept}` : '';
}
