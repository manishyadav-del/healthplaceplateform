import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { storage } from '@/lib/storage';

const PRIVATE_HEADERS = {
  'Cache-Control': 'private, no-cache, no-store, must-revalidate',
  'Accept-Ranges': 'bytes',
};

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE_HEADERS });
    }

    const { id } = await params;
    const document = await prisma.healthDocument.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        title: true,
        fileUrl: true,
        fileType: true,
        fileSize: true,
      },
    });

    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404, headers: PRIVATE_HEADERS });
    }

    // Strict ownership verification: only the owner may access their private clinical document
    if (document.userId !== user.id) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to access this private health document.' },
        { status: 403, headers: PRIVATE_HEADERS }
      );
    }

    const filename = document.fileUrl.replace('/uploads/', '');
    const stats = await storage.getFileStats(filename);
    const totalSize = stats.size;

    const safeTitle = document.title.replace(/[^a-zA-Z0-9_.-]/g, '_');
    const contentType = document.fileType || 'application/octet-stream';
    const rangeHeader = request.headers.get('range');

    if (rangeHeader && rangeHeader.startsWith('bytes=')) {
      const [startStr, endStr] = rangeHeader.replace('bytes=', '').split('-');
      const start = startStr ? parseInt(startStr, 10) : 0;
      const end = endStr ? Math.min(parseInt(endStr, 10), totalSize - 1) : totalSize - 1;

      if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start >= totalSize || start > end) {
        return new Response(null, {
          status: 416,
          headers: {
            ...PRIVATE_HEADERS,
            'Content-Range': `bytes */${totalSize}`,
          },
        });
      }

      const chunkSize = end - start + 1;
      const stream = storage.getFileStream(filename, { start, end });

      return new Response(stream, {
        status: 206,
        headers: {
          ...PRIVATE_HEADERS,
          'Content-Type': contentType,
          'Content-Disposition': `inline; filename="${safeTitle}"`,
          'Content-Range': `bytes ${start}-${end}/${totalSize}`,
          'Content-Length': String(chunkSize),
        },
      });
    }

    const stream = storage.getFileStream(filename);

    return new Response(stream, {
      status: 200,
      headers: {
        ...PRIVATE_HEADERS,
        'Content-Type': contentType,
        'Content-Disposition': `inline; filename="${safeTitle}"`,
        'Content-Length': String(totalSize),
      },
    });
  } catch (error) {
    console.error('Document download error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json(
      { error: 'Failed to access private document or file is missing' },
      { status: 500, headers: PRIVATE_HEADERS }
    );
  }
}
