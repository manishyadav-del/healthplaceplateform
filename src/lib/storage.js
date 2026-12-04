import fs from 'fs/promises';
import fsSync from 'fs';
import { Readable } from 'stream';
import path from 'path';
import crypto from 'crypto';

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

class PrivateVaultStorageProvider {
  constructor() {
    // Private directory outside the public folder to prevent unauthorized direct URL access
    this.vaultDir = process.env.VAULT_DIR || path.join(process.cwd(), 'storage', 'private_vault');
  }

  async ensureDir() {
    try {
      await fs.access(this.vaultDir);
    } catch {
      await fs.mkdir(this.vaultDir, { recursive: true });
    }
  }

  verifyFileSignature(buffer, mimeType) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false;
    if (mimeType === 'application/pdf') {
      return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    }
    if (mimeType === 'image/png') {
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    }
    if (mimeType === 'image/jpeg') {
      return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    if (mimeType === 'image/webp') {
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;
    }
    if (mimeType === 'text/plain') {
      // Reject binary null bytes in plain text uploads
      return !buffer.includes(0x00);
    }
    return false;
  }

  async saveFile(buffer, originalFilename, mimeType) {
    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      throw new Error(`File type ${mimeType} is not supported. Please upload PDF, PNG, JPG, or DOCX.`);
    }

    if (buffer.length > MAX_SIZE_BYTES) {
      throw new Error('File exceeds the 10MB size limit.');
    }

    if (!this.verifyFileSignature(buffer, mimeType)) {
      throw new Error('File content does not match the declared file type.');
    }

    await this.ensureDir();

    const ext = path.extname(originalFilename) || '.bin';
    const safeBase = path
      .basename(originalFilename, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 30);
    const uniqueId = crypto.randomBytes(12).toString('hex');
    const finalFilename = `${safeBase}-${uniqueId}${ext}`;
    const destinationPath = path.join(this.vaultDir, finalFilename);

    await fs.writeFile(destinationPath, buffer);

    return {
      filename: finalFilename,
      size: buffer.length,
      mimeType,
    };
  }

  async getFileBuffer(filename) {
    const sanitized = path.basename(filename);
    const filePath = path.join(this.vaultDir, sanitized);
    return fs.readFile(filePath);
  }

  async getFileStats(filename) {
    const sanitized = path.basename(filename);
    const filePath = path.join(this.vaultDir, sanitized);
    return fs.stat(filePath);
  }

  getFileStream(filename, { start, end } = {}) {
    const sanitized = path.basename(filename);
    const filePath = path.join(this.vaultDir, sanitized);
    const opts = {};
    if (typeof start === 'number') opts.start = start;
    if (typeof end === 'number') opts.end = end;
    const nodeStream = fsSync.createReadStream(filePath, opts);
    return Readable.toWeb(nodeStream);
  }

  async deleteFile(filename) {
    try {
      const sanitized = path.basename(filename);
      const filePath = path.join(this.vaultDir, sanitized);
      await fs.unlink(filePath);
      return true;
    } catch (err) {
      console.warn(`File deletion failed for ${filename}:`, err.message);
      return false;
    }
  }
}

// Storage abstraction instance
export const storage = new PrivateVaultStorageProvider();
export default storage;
