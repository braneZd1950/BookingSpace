import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { createReadStream, createWriteStream, readFileSync, writeFileSync } from 'node:fs';
import { finished } from 'node:stream/promises';

const ALGO = 'aes-256-gcm';
const IV_LEN = 12;
const TAG_LEN = 16;
const MAGIC = Buffer.from('BLZB1'); // Blizari backup v1

/** Derive 32-byte key from env secret (any length ≥ 32). */
export function backupKeyFromSecret(secret) {
  const raw = String(secret || '').trim();
  if (raw.length < 32) {
    throw new Error('BACKUP_ENCRYPTION_KEY must be at least 32 characters');
  }
  return createHash('sha256').update(raw).digest();
}

/**
 * Encrypt a file. Layout: MAGIC | IV | CIPHERTEXT | AUTH_TAG
 * Uses buffered path (fine for pilot DB sizes).
 */
export function encryptFile(inputPath, outputPath, key) {
  const plain = readFileSync(inputPath);
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALGO, key, iv);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  writeFileSync(outputPath, Buffer.concat([MAGIC, iv, encrypted, tag]));
}

/**
 * Decrypt `.enc` archive produced by encryptFile.
 */
export function decryptFile(inputPath, outputPath, key) {
  const buf = readFileSync(inputPath);
  if (buf.length < MAGIC.length + IV_LEN + TAG_LEN + 1) {
    throw new Error('Encrypted backup is truncated');
  }
  if (!buf.subarray(0, MAGIC.length).equals(MAGIC)) {
    throw new Error('Not a Blizari backup archive (bad magic)');
  }
  const iv = buf.subarray(MAGIC.length, MAGIC.length + IV_LEN);
  const tag = buf.subarray(buf.length - TAG_LEN);
  const ciphertext = buf.subarray(MAGIC.length + IV_LEN, buf.length - TAG_LEN);
  const decipher = createDecipheriv(ALGO, key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  writeFileSync(outputPath, plain);
}

/** Stream helper kept for large future dumps (same layout). */
export async function encryptFileStream(inputPath, outputPath, key) {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALGO, key, iv);
  const out = createWriteStream(outputPath);
  out.write(MAGIC);
  out.write(iv);
  const input = createReadStream(inputPath);
  input.pipe(cipher).pipe(out, { end: false });
  await finished(cipher);
  out.write(cipher.getAuthTag());
  out.end();
  await finished(out);
}

export function todayStamp(date = new Date()) {
  return date.toISOString().slice(0, 10);
}
