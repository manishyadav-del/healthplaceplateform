import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { withMonitoring } from '@/lib/monitoring/instrument';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

const prefSchema = z.object({
  allowMatching: z.boolean().optional(),
  selectedTopics: z.array(z.string().max(60)).max(15).optional(),
  recoveryInterests: z.array(z.string().max(60)).max(15).optional(),
  wellnessGoals: z.array(z.string().max(60)).max(15).optional(),
  notifyComments: z.boolean().optional(),
  notifyReactions: z.boolean().optional(),
  notifyFollowers: z.boolean().optional(),
  notifyMessages: z.boolean().optional(),
  recordLearningActivity: z.boolean().optional(),
});

async function handleGET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const pref = await prisma.userCommunityPreference.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });

  return NextResponse.json(
    {
      preferences: {
        allowMatching: pref.allowMatching,
        selectedTopics: JSON.parse(pref.selectedTopics || '[]'),
        recoveryInterests: JSON.parse(pref.recoveryInterests || '[]'),
        wellnessGoals: JSON.parse(pref.wellnessGoals || '[]'),
        notifyComments: pref.notifyComments,
        notifyReactions: pref.notifyReactions,
        notifyFollowers: pref.notifyFollowers,
        notifyMessages: pref.notifyMessages,
        learningStreak: pref.learningStreak,
        lastLearningDate: pref.lastLearningDate,
      },
    },
    { headers: NO_STORE_HEADERS }
  );
}

async function handlePUT(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

  const body = await request.json().catch(() => ({}));
  const parsed = prefSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid preference data' }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const d = parsed.data;
  const existing = await prisma.userCommunityPreference.findUnique({ where: { userId: user.id } });

  const updateData = {};
  if (d.allowMatching !== undefined) updateData.allowMatching = d.allowMatching;
  if (d.selectedTopics !== undefined) updateData.selectedTopics = JSON.stringify(d.selectedTopics);
  if (d.recoveryInterests !== undefined) updateData.recoveryInterests = JSON.stringify(d.recoveryInterests);
  if (d.wellnessGoals !== undefined) updateData.wellnessGoals = JSON.stringify(d.wellnessGoals);
  if (d.notifyComments !== undefined) updateData.notifyComments = d.notifyComments;
  if (d.notifyReactions !== undefined) updateData.notifyReactions = d.notifyReactions;
  if (d.notifyFollowers !== undefined) updateData.notifyFollowers = d.notifyFollowers;
  if (d.notifyMessages !== undefined) updateData.notifyMessages = d.notifyMessages;

  if (d.recordLearningActivity) {
    const today = new Date().toISOString().slice(0, 10);
    const last = existing?.lastLearningDate?.toISOString().slice(0, 10);
    if (last !== today) {
      updateData.learningStreak = (existing?.learningStreak || 0) + 1;
      updateData.lastLearningDate = new Date();
    }
  }

  const updated = await prisma.userCommunityPreference.upsert({
    where: { userId: user.id },
    update: updateData,
    create: { userId: user.id, ...updateData },
  });

  return NextResponse.json(
    {
      preferences: {
        allowMatching: updated.allowMatching,
        selectedTopics: JSON.parse(updated.selectedTopics || '[]'),
        recoveryInterests: JSON.parse(updated.recoveryInterests || '[]'),
        wellnessGoals: JSON.parse(updated.wellnessGoals || '[]'),
        notifyComments: updated.notifyComments,
        notifyReactions: updated.notifyReactions,
        notifyFollowers: updated.notifyFollowers,
        notifyMessages: updated.notifyMessages,
        learningStreak: updated.learningStreak,
        lastLearningDate: updated.lastLearningDate,
      },
    },
    { headers: NO_STORE_HEADERS }
  );
}

export const GET = withMonitoring(handleGET, { module: 'community', route: '/api/community/preferences' });
export const PUT = withMonitoring(handlePUT, { module: 'community', route: '/api/community/preferences' });
