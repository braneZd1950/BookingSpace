#!/usr/bin/env node
/**
 * Backup B crypto self-test (no mongodump / no Atlas).
 * Proves AES-256-GCM round-trip for the archive layout used in production dumps.
 *
 * Usage: node scripts/backup/crypto-selftest.mjs
 */
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { backupKeyFromSecret, decryptFile, encryptFile } from './lib/cryptoArchive.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = path.join(root, 'tmp', 'backup-selftest');
const plainPath = path.join(dir, 'sample.archive.gz');
const encPath = `${plainPath}.enc`;
const roundTripPath = path.join(dir, 'sample.roundtrip.archive.gz');

mkdirSync(dir, { recursive: true });

const secret = `blizari-selftest-${randomBytes(24).toString('hex')}`;
const key = backupKeyFromSecret(secret);
const payload = Buffer.concat([
  Buffer.from('BLIZARI-BACKUP-SELFTEST\n'),
  randomBytes(64 * 1024),
]);
writeFileSync(plainPath, payload);

const started = Date.now();
encryptFile(plainPath, encPath, key);
decryptFile(encPath, roundTripPath, key);
const elapsedMs = Date.now() - started;

const restored = readFileSync(roundTripPath);
const ok = restored.equals(payload);
const digest = createHash('sha256').update(restored).digest('hex').slice(0, 16);

rmSync(dir, { recursive: true, force: true });

if (!ok) {
  console.error('[backup-selftest] FAIL — round-trip bytes differ');
  process.exit(1);
}

console.log(`[backup-selftest] OK encrypt→decrypt (${payload.length} bytes, ${elapsedMs}ms, sha256=${digest}…)`);
console.log('[backup-selftest] Full Atlas restore drill still required on staging (see DISASTER_RECOVERY.md).');
