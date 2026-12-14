import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { hashPassword, setSessionCookie } from '@/lib/auth';
import { registerSchema } from '@/lib/validations';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

async function handlePOST(request) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    const rl = checkRateLimit(`auth:register:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid input data' },
        { status: 400 }
      );
    }

    const { name, email, password, dateOfBirth } = parsed.data;

    let parsedDob = null;
    if (dateOfBirth) {
      const candidate = new Date(dateOfBirth);
      if (Number.isNaN(candidate.getTime()) || candidate > new Date()) {
        return NextResponse.json(
          { error: 'Please enter a valid date of birth' },
          { status: 400 }
        );
      }
      parsedDob = candidate;
    }

    // Check existing
    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // Create user and isolated profile
    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        passwordHash,
        role: 'USER',
        status: 'ACTIVE',
        profile: {
          create: {
            ...(parsedDob ? { dateOfBirth: parsedDob } : {}),
          },
        },
        healthJourney: {
          create: {},
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    // Create welcoming notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Welcome to Personal Health Journey',
        message: 'Your private health vault is ready. Start by logging your first symptom, medication, or wellness goal.',
        type: 'SYSTEM',
        link: '/dashboard',
      },
    });

    await setSessionCookie(user);

    return NextResponse.json(
      { message: 'Registration successful', user },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration API Error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred during registration' },
      { status: 500 }
    );
  }
}

export const POST = withMonitoring(handlePOST, { module: 'auth', route: '/api/auth/register' });
