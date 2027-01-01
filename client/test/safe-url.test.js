import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { isSafeHttpsUrl, sanitizeAnalyticsPath } from '../../shared/safeUrl.js';

describe('safe URL helpers', () => {
  test('analytics paths never keep reset or confirm tokens', () => {
    assert.equal(sanitizeAnalyticsPath('/nova-lozinka?token=secret-token'), '/nova-lozinka');
    assert.equal(sanitizeAnalyticsPath('/potvrda-emaila?token=secret-token'), '/potvrda-emaila');
    assert.equal(sanitizeAnalyticsPath('/otkrij?q=joga'), '/otkrij?q=joga');
  });

  test('maps links must be https', () => {
    assert.equal(isSafeHttpsUrl('https://maps.google.com/?q=Zagreb'), true);
    assert.equal(isSafeHttpsUrl('http://maps.google.com/?q=Zagreb'), false);
    assert.equal(isSafeHttpsUrl('javascript:alert(1)'), false);
    assert.equal(isSafeHttpsUrl('data:text/html,hi'), false);
  });
});
