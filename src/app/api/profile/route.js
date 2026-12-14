import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import prisma from '@/lib/db';
import { profileSchema } from '@/lib/validations';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });
    }

    const profile = await prisma.profile.findUnique({
      where: { userId: user.id },
    });

    const journey = await prisma.healthJourney.findUnique({
      where: { userId: user.id },
    });

    return NextResponse.json(
      {
        user,
        profile: profile || {},
        journey: journey || {},
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Get Profile Error:', error);
    return NextResponse.json({ error: 'Failed to retrieve profile' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

async function handlePUT(request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = profileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid profile data' },
        { status: 400 }
      );
    }

    const {
      name,
      bio,
      dateOfBirth,
      gender,
      bloodGroup,
      emergencyContact,
      preferredTopics,
      healthInterests,
      location,
      profileVisibility,
    } = parsed.data;

    // Update user name if changed
    if (name && name !== user.name) {
      await prisma.user.update({
        where: { id: user.id },
        data: { name },
      });
    }

    // Upsert profile
    const updatedProfile = await prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        bio,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender,
        bloodGroup,
        emergencyContact,
        preferredTopics,
        healthInterests,
        location,
        ...(profileVisibility ? { profileVisibility } : {}),
      },
      create: {
        userId: user.id,
        bio,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender,
        bloodGroup,
        emergencyContact,
        preferredTopics,
        healthInterests,
        location,
        profileVisibility: profileVisibility || 'PRIVATE',
      },
    });

    return NextResponse.json(
      {
        message: 'Profile updated successfully',
        profile: updatedProfile,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Update Profile Error:', error);
    return NextResponse.json(
      { error: 'Failed to update profile' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export const GET = withMonitoring(handleGET, { module: 'profile', route: '/api/profile' });
export const PUT = withMonitoring(handlePUT, { module: 'profile', route: '/api/profile' });
