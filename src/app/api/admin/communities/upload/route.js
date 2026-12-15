import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { getSessionUser, hasRole } from '@/lib/auth';

const NO_STORE = { 'Cache-Control': 'no-store' };
const MAX_BYTES = 2 * 1024 * 1024;

function detectImage(buf) {
  if (buf.length > 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  return null; // SVG intentionally excluded (script injection risk)
}

// Admin image upload for community icons and the directory hero image.
export async function POST(request) {
  try {
    const user = await getSessionUser();
    if (!user || !hasRole(user.role, ['ADMIN', 'MODERATOR'])) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: NO_STORE });
    }

    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No file provided' }, { status: 400, headers: NO_STORE });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be 2MB or smaller' }, { status: 400, headers: NO_STORE });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = detectImage(buffer);
    if (!ext) {
      return NextResponse.json({ error: 'Only PNG, JPG or WEBP images are allowed' }, { status: 400, headers: NO_STORE });
    }

    const dir = path.join(process.cwd(), 'public', 'uploads', 'community');
    await fs.mkdir(dir, { recursive: true });
    const name = `${crypto.randomUUID()}.${ext}`;
    await fs.writeFile(path.join(dir, name), buffer);

    return NextResponse.json({ url: `/uploads/community/${name}` }, { status: 201, headers: NO_STORE });
  } catch (error) {
    console.error('Community image upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500, headers: NO_STORE });
  }
}
