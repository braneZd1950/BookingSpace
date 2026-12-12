#!/usr/bin/env node
/**
 * Decrypt Backup B archive and mongorestore into a NON-production URI.
 *
 * Required:
 *   BACKUP_ENCRYPTION_KEY
 *   RESTORE_MONGO_URI     must NOT equal production app URI; prefer staging/temp
 *   --file path/to/blizari-backup-YYYY-MM-DD.archive.gz.enc
 *
 * Safety: refuses if RESTORE_MONGO_URI looks like the same host+db as MONGO_URI
 * unless --force-same-cluster is passed (still never recommended for prod).
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { backupKeyFromSecret, decryptFile } from './lib/cryptoArchive.mjs';

function argValue(flag) {
  const idx = process.argv.indexOf(flag);
  if (idx === -1) return null;
  return process.argv[idx + 1] || null;
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value?.trim()) {
    console.error(`Missing required env: ${name}`);
    process.exit(1);
  }
  return value.trim();
}

function which(bin) {
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', [bin], {
    encoding: 'utf8',
  });
  return probe.status === 0;
}

function mongoTarget(uri) {
  try {
    const parsed = new URL(uri);
    return `${parsed.host}${parsed.pathname}`;
  } catch {
    return uri;
  }
}

const encFile = argValue('--file');
if (!encFile) {
  console.error('Usage: node scripts/backup/restore-mongo.mjs --file path/to/backup.archive.gz.enc');
  process.exit(1);
}

const key = backupKeyFromSecret(requireEnv('BACKUP_ENCRYPTION_KEY'));
const restoreUri = requireEnv('RESTORE_MONGO_URI');
const appUri = process.env.MONGO_URI?.trim();
const forceSame = process.argv.includes('--force-same-cluster');

if (appUri && mongoTarget(appUri) === mongoTarget(restoreUri) && !forceSame) {
  console.error('REFUSED: RESTORE_MONGO_URI matches MONGO_URI host/db. Use staging, or pass --force-same-cluster only with owner approval.');
  process.exit(2);
}

if (!which('mongorestore')) {
  console.error('mongorestore not found. Install MongoDB Database Tools.');
  process.exit(1);
}

const tmp = mkdtempSync(path.join(os.tmpdir(), 'blizari-restore-'));
const archivePath = path.join(tmp, 'restore.archive.gz');

try {
  console.log(`[restore] decrypting ${encFile}`);
  decryptFile(encFile, archivePath, key);
  console.log(`[restore] mongorestore → ${mongoTarget(restoreUri)}`);
  const result = spawnSync(
    'mongorestore',
    [`--uri=${restoreUri}`, `--archive=${archivePath}`, '--gzip', '--drop'],
    { encoding: 'utf8' },
  );
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout || 'mongorestore failed');
    process.exit(result.status || 1);
  }
  console.log('[restore] ok — run smoke against staging before any production cutover');
  console.log('[restore] record the drill in docs/DISASTER_RECOVERY.md');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
