import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { storage } from '@/lib/storage';

export async function GET(request, { params }) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const document = await prisma.healthDocument.findUnique({
      where: { id },
    });

    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    // Strict ownership verification: only the owner may access their private clinical document
    if (document.userId !== user.id) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to access this private health document.' },
        { status: 403 }
      );
    }

    const filename = document.fileUrl.replace('/uploads/', '');
    const fileBuffer = await storage.getFileBuffer(filename);

    const safeTitle = document.title.replace(/[^a-zA-Z0-9_.-]/g, '_');

    return new Response(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': document.fileType || 'application/octet-stream',
        'Content-Disposition': `inline; filename="${safeTitle}"`,
        'Cache-Control': 'private, no-cache, no-store, must-revalidate',
        'Content-Length': String(document.fileSize),
      },
    });
  } catch (error) {
    console.error('Document download error:', error);
    return NextResponse.json(
      { error: 'Failed to access private document or file is missing' },
      { status: 500 }
    );
  }
}
