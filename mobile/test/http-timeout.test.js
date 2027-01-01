import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const http = readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/api/http.js'),
  'utf8',
);

describe('mobile HTTP timeout', () => {
  test('fetch uses AbortController and a finite timeout', () => {
    assert.match(http, /AbortController/);
    assert.match(http, /setTimeout\(\(\) => controller\.abort\(\), 20000\)/);
    assert.match(http, /TIMEOUT/);
  });
});
