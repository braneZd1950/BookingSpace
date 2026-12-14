/**
 * Base URL za postojeći Express API (isti kao web `VITE_API_URL`).
 * Expo: postavi EXPO_PUBLIC_API_URL (na fizičkom telefonu koristi LAN IP, ne localhost).
 *
 * EAS profili: preview → produkcijski API (pilot dok staging nije live);
 * preview-staging → https://blizari-staging.onrender.com/api (nakon ops provisioninga).
 */
export function getAppEnv() {
  const fromEnv =
    (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_APP_ENV)
    || '';
  const trimmed = String(fromEnv || '').trim().toLowerCase();
  if (trimmed) return trimmed;
  if (typeof __DEV__ !== 'undefined' && __DEV__) return 'development';
  return 'production';
}

export function getApiBaseUrl() {
  const fromEnv =
    (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL)
    || (typeof process !== 'undefined' && process.env?.API_URL)
    || '';
  const trimmed = String(fromEnv || '').trim().replace(/\/$/, '');
  if (trimmed) return trimmed;

  const isRelease = typeof __DEV__ !== 'undefined'
    ? !__DEV__
    : (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production');
  if (isRelease) {
    throw new Error('EXPO_PUBLIC_API_URL must be set for production / release builds.');
  }
  return 'http://localhost:4001/api';
}
