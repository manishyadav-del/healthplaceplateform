import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { storage } from '@/lib/storage';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50));
    const skip = (page - 1) * limit;

    const where = { userId: user.id };
    if (category && category !== 'ALL') {
      where.category = category;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { facilityName: { contains: search, mode: 'insensitive' } },
        { tags: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [documents, total] = await Promise.all([
      prisma.healthDocument.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          appointment: {
            select: { doctorName: true, clinicOrHospital: true, appointmentDate: true },
          },
        },
      }),
      prisma.healthDocument.count({ where }),
    ]);

    const formatted = documents.map((doc) => ({
      ...doc,
      downloadUrl: `/api/journey/documents/${doc.id}/download`,
    }));

    return NextResponse.json(
      {
        documents: formatted,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Fetch documents error:', error);
    return NextResponse.json({ error: 'Failed to retrieve documents' }, { status: 500 });
  }
}

async function handlePOST(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rl = checkRateLimit(`documents:upload:${user.id}`, 30, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const formData = await request.formData();
    const file = formData.get('file');
    const title = formData.get('title');
    const description = formData.get('description');
    const category = formData.get('category') || 'OTHER';
    const documentDate = formData.get('documentDate');
    const facilityName = formData.get('facilityName');
    const tags = formData.get('tags');
    const appointmentId = formData.get('appointmentId');
    const relatedRecordType = formData.get('relatedRecordType');
    const relatedRecordId = formData.get('relatedRecordId');
    const visibility = formData.get('visibility') || 'PRIVATE';

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'A valid document file is required' }, { status: 400 });
    }

    if (!title || title.trim().length === 0) {
      return NextResponse.json({ error: 'Document title is required' }, { status: 400 });
    }

    if (typeof file.size === 'number' && file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: 'File exceeds the 10MB size limit.' }, { status: 400 });
    }

    // Verify appointment ownership if appointmentId is provided (IDOR prevention)
    if (appointmentId) {
      const ownedAppointment = await prisma.appointment.findFirst({
        where: { id: appointmentId, userId: user.id },
      });
      if (!ownedAppointment) {
        return NextResponse.json({ error: 'Referenced appointment not found or unauthorized' }, { status: 404 });
      }
    }

    // Convert file to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Save using private vault storage abstraction
    const saved = await storage.saveFile(buffer, file.name, file.type);

    const document = await prisma.healthDocument.create({
      data: {
        userId: user.id,
        title: title.trim(),
        description: description ? description.trim() : null,
        category,
        fileUrl: saved.filename,
        fileType: file.type,
        fileSize: saved.size,
        documentDate: documentDate ? new Date(documentDate) : new Date(),
        facilityName: facilityName ? facilityName.trim() : null,
        tags: tags ? tags.trim() : null,
        appointmentId: appointmentId || null,
        relatedRecordType: relatedRecordType || null,
        relatedRecordId: relatedRecordId || null,
        visibility,
      },
    });

    return NextResponse.json(
      {
        document: {
          ...document,
          downloadUrl: `/api/journey/documents/${document.id}/download`,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Document upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload document' },
      { status: 500 }
    );
  }
}

export const GET = withMonitoring(handleGET, { module: 'documents', route: '/api/journey/documents' });
export const POST = withMonitoring(handlePOST, { module: 'documents', route: '/api/journey/documents' });
