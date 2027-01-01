import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(rel) {
  return readFileSync(path.join(root, rel), 'utf8');
}

describe('frontend remediation guards', () => {
  test('analytics and GA never send raw location href or reset tokens', () => {
    const tracker = read('src/components/UsageTracker.jsx');
    const ga = read('src/lib/ga.js');
    assert.match(tracker, /sanitizeAnalyticsPath/);
    assert.match(tracker, /sanitizeAnalyticsPath\(`\$\{location\.pathname\}/);
    assert.match(ga, /sanitizeAnalyticsPath/);
    assert.doesNotMatch(ga, /page_location:\s*window\.location\.href/);
  });

  test('logout disables web push before clearing the session', () => {
    const clear = read('src/lib/clearSession.js');
    assert.match(clear, /disableWebPush/);
    assert.ok(clear.indexOf('disableWebPush') < clear.indexOf('localStorage.removeItem'));
  });

  test('setup revokes blob previews and GIS listeners abort on unmount', () => {
    const setup = read('src/pages/owner/SetupPage.jsx');
    const gis = read('src/components/GoogleAuthButton.jsx');
    assert.match(setup, /revokeObjectURL/);
    assert.match(gis, /abort\.abort/);
    assert.match(gis, /if \(cancelled\) return/);
  });

  test('service worker cache writes use waitUntil', () => {
    const sw = read('public/sw.js');
    assert.match(sw, /event\.waitUntil\(caches\.open/);
  });

  test('routes are code-split', () => {
    const app = read('src/app/App.jsx');
    assert.match(app, /lazy\(/);
    assert.match(app, /Suspense/);
  });

  test('confirm and reset pages strip tokens from the address bar', () => {
    const confirm = read('src/pages/public/ConfirmEmailPage.jsx');
    const reset = read('src/pages/public/ResetPasswordPage.jsx');
    assert.match(confirm, /history\.replaceState\(\{\}, '', '\/potvrda-emaila'\)/);
    assert.match(reset, /history\.replaceState\(\{\}, '', '\/nova-lozinka'\)/);
  });

  test('booking errors explain unverified email and contact-only studios', () => {
    const errors = read('src/lib/bookingErrors.js');
    assert.match(errors, /EMAIL_NOT_VERIFIED/);
    assert.match(errors, /BOOKING_CONTACT_ONLY/);
  });
});
