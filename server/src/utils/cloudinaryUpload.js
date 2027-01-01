import { randomBytes } from 'crypto';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import env from '../config/env.js';

export function cloudinaryReady() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  return Boolean(cloudName && apiKey && apiSecret);
}

/**
 * @param {Buffer} buffer
 * @param {{ folder: string, resourceType: 'image' | 'video', timeoutMs?: number }} options
 */
export function uploadBufferToCloudinary(buffer, {
  folder,
  resourceType,
  timeoutMs,
}) {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        ...(timeoutMs ? { timeout: timeoutMs } : {}),
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      },
    );
    stream.end(buffer);
  });
}

/** Stream a disk file to Cloudinary without loading the whole video into RAM. */
export function uploadFileToCloudinary(filePath, {
  folder,
  resourceType,
  timeoutMs,
}) {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        ...(timeoutMs ? { timeout: timeoutMs } : {}),
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      },
    );
    const reader = fsSync.createReadStream(filePath);
    reader.on('error', reject);
    reader.pipe(stream);
  });
}

/**
 * @param {{ buffer: Buffer, mimetype: string }} file
 * @param {{ tenantId: string, subdir?: string, extension: string }} options
 */
export async function storeLocalUpload(file, { tenantId, subdir = '', extension }) {
  const safeId = String(tenantId).replace(/[^a-f\d]/gi, '');
  const filename = `${randomBytes(12).toString('hex')}.${extension}`;
  const dir = path.resolve(process.cwd(), 'uploads', safeId, ...(subdir ? [subdir] : []));
  await fs.mkdir(dir, { recursive: true });
  const dest = path.join(dir, filename);
  if (file.path && !file.buffer) await fs.copyFile(file.path, dest);
  else await fs.writeFile(dest, file.buffer);
  const suffix = subdir ? `${safeId}/${subdir}/${filename}` : `${safeId}/${filename}`;
  return `/uploads/${suffix}`;
}
