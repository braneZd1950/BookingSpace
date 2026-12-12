#!/usr/bin/env node
/**
 * Backup B — mongodump → encrypt → optional S3/B2 upload via AWS CLI.
 *
 * Required env:
 *   BACKUP_MONGO_URI          read-only Mongo URI (not app write user)
 *   BACKUP_ENCRYPTION_KEY     ≥32 chars, separate from JWT/MONGO secrets
 *
 * Optional:
 *   BACKUP_OUT_DIR            default: ./tmp/backups
 *   BACKUP_S3_BUCKET          if set, runs: aws s3 cp … (needs aws CLI)
 *   BACKUP_S3_ENDPOINT        e.g. https://s3.eu-central-003.backblazeb2.com
 *   BACKUP_S3_REGION
 *   BACKUP_KEEP_LOCAL=1       keep plaintext dump (default: delete after encrypt)
 *
 * Never expose as a public HTTP route. Run via cron / GitHub Actions / manual ops.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, existsSync, readdirSync, unlinkSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { backupKeyFromSecret, encryptFile, todayStamp } from './lib/cryptoArchive.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = process.env.BACKUP_OUT_DIR
  || path.join(root, 'tmp', 'backups');

function requireEnv(name) {
  const value = process.env[name];
  if (!value?.trim()) {
    console.error(`Missing required env: ${name}`);
    process.exit(1);
  }
  return value.trim();
}

function run(cmd, args, opts = {}) {
  const result = spawnSync(cmd, args, {
    encoding: 'utf8',
    shell: false,
    ...opts,
  });
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout || `${cmd} failed`);
    process.exit(result.status || 1);
  }
  return result;
}

function which(bin) {
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', [bin], {
    encoding: 'utf8',
  });
  return probe.status === 0;
}

function applyRetention(dir, { daily = 30 } = {}) {
  if (!existsSync(dir)) return;
  const files = readdirSync(dir)
    .filter((name) => /^blizari-backup-\d{4}-\d{2}-\d{2}\.archive\.gz\.enc$/.test(name))
    .map((name) => ({ name, mtime: statSync(path.join(dir, name)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  for (const stale of files.slice(daily)) {
    unlinkSync(path.join(dir, stale.name));
    console.log(`[backup] retention removed ${stale.name}`);
  }
}

const mongoUri = requireEnv('BACKUP_MONGO_URI');
const key = backupKeyFromSecret(requireEnv('BACKUP_ENCRYPTION_KEY'));
const stamp = todayStamp();
mkdirSync(outDir, { recursive: true });

const archivePath = path.join(outDir, `blizari-backup-${stamp}.archive.gz`);
const encPath = `${archivePath}.enc`;

if (!which('mongodump')) {
  console.error('mongodump not found. Install MongoDB Database Tools.');
  process.exit(1);
}

console.log(`[backup] dumping to ${archivePath}`);
run('mongodump', [
  `--uri=${mongoUri}`,
  `--archive=${archivePath}`,
  '--gzip',
]);

console.log(`[backup] encrypting → ${encPath}`);
encryptFile(archivePath, encPath, key);

if (process.env.BACKUP_KEEP_LOCAL !== '1') {
  rmSync(archivePath, { force: true });
}

const bucket = process.env.BACKUP_S3_BUCKET?.trim();
if (bucket) {
  if (!which('aws')) {
    console.error('BACKUP_S3_BUCKET set but aws CLI not found');
    process.exit(1);
  }
  const keyName = path.basename(encPath);
  const dest = `s3://${bucket}/${keyName}`;
  const args = ['s3', 'cp', encPath, dest];
  if (process.env.BACKUP_S3_ENDPOINT) {
    args.push('--endpoint-url', process.env.BACKUP_S3_ENDPOINT);
  }
  if (process.env.BACKUP_S3_REGION) {
    args.push('--region', process.env.BACKUP_S3_REGION);
  }
  console.log(`[backup] uploading ${dest}`);
  run('aws', args, {
    env: {
      ...process.env,
      AWS_ACCESS_KEY_ID: process.env.BACKUP_S3_ACCESS_KEY || process.env.AWS_ACCESS_KEY_ID,
      AWS_SECRET_ACCESS_KEY: process.env.BACKUP_S3_SECRET_KEY || process.env.AWS_SECRET_ACCESS_KEY,
    },
  });
}

applyRetention(outDir, { daily: Number(process.env.BACKUP_RETENTION_DAILY || 30) });
console.log(`[backup] ok ${encPath}`);
