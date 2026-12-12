import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  backupKeyFromSecret,
  decryptFile,
  encryptFile,
} from '../../scripts/backup/lib/cryptoArchive.mjs';

test('backup encrypt/decrypt round-trip', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'blizari-bak-'));
  try {
    const plain = path.join(dir, 'dump.archive.gz');
    const enc = path.join(dir, 'dump.archive.gz.enc');
    const out = path.join(dir, 'out.archive.gz');
    writeFileSync(plain, Buffer.from('mongodump-bytes-test-payload'));
    const key = backupKeyFromSecret('x'.repeat(32) + '-blizari-backup-key');
    encryptFile(plain, enc, key);
    decryptFile(enc, out, key);
    assert.equal(readFileSync(out).toString(), 'mongodump-bytes-test-payload');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
