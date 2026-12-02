import fs from 'fs/promises';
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

  async saveFile(buffer, originalFilename, mimeType) {
    if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
      throw new Error(`File type ${mimeType} is not supported. Please upload PDF, PNG, JPG, or DOCX.`);
    }

    if (buffer.length > MAX_SIZE_BYTES) {
      throw new Error('File exceeds the 10MB size limit.');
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
