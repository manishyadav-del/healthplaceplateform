import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { checkRateLimit, rateLimitResponse } from '@/lib/rateLimit';

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store' };

async function handleGET(request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: NO_STORE_HEADERS });

    const rl = checkRateLimit(`timeline:get:${user.id}`, 120, 60 * 1000);
    if (!rl.allowed) return rateLimitResponse(rl.retryAfterSeconds);

    const { searchParams } = new URL(request.url);
    const activityType = searchParams.get('type'); // all, symptom, medicine, medlog, appointment, measurement, nutrition, water, sleep, journal, goal, document
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const search = searchParams.get('search')?.toLowerCase();
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50));
    const fetchLimit = Math.min(page * limit, 200);

    const dateFilter = (field) => {
      if (!from && !to) return undefined;
      const f = {};
      if (from) f.gte = new Date(from);
      if (to) f.lte = new Date(to);
      return f;
    };

    const promises = [];

    // 1. Symptoms
    if (!activityType || activityType === 'all' || activityType === 'symptom') {
      const where = { userId: user.id };
      const d = dateFilter('onsetDate');
      if (d) where.onsetDate = d;
      promises.push(
        prisma.symptom
          .findMany({ where, orderBy: { onsetDate: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'SYMPTOM',
              title: i.name,
              description: `${i.severity} severity (${i.severityScore || 5}/10)${i.bodyLocation ? ` - Location: ${i.bodyLocation}` : ''}${i.triggers ? ` | Triggers: ${i.triggers}` : ''}`,
              severity: i.severity,
              severityScore: i.severityScore,
              status: i.status,
              duration: i.duration,
              date: i.onsetDate,
              link: '/dashboard/symptoms',
            }))
          )
      );
    }

    // 2. Medicines
    if (!activityType || activityType === 'all' || activityType === 'medicine') {
      const where = { userId: user.id };
      const d = dateFilter('startDate');
      if (d) where.startDate = d;
      promises.push(
        prisma.medicine
          .findMany({ where, orderBy: { startDate: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'MEDICINE',
              title: i.name,
              description: `${i.purpose} — Dosage: ${i.dosage}${i.frequency ? ` (${i.frequency})` : ''}${i.prescribingDoctor ? ` | Prescribed by ${i.prescribingDoctor}` : ''}`,
              isActive: i.isActive,
              date: i.startDate,
              link: '/dashboard/medicines',
            }))
          )
      );
    }

    // 3. Medication Logs
    if (!activityType || activityType === 'all' || activityType === 'medlog') {
      const where = { userId: user.id };
      const d = dateFilter('scheduledDate');
      if (d) where.scheduledDate = d;
      promises.push(
        prisma.medicationLog
          .findMany({ where, orderBy: { scheduledDate: 'desc' }, take: limit, include: { medicine: true } })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'MEDLOG',
              title: `Dose: ${i.medicine.name} (${i.status})`,
              description: `Scheduled at ${i.scheduledTime || 'morning'}${i.takenAt ? ` • Taken at ${new Date(i.takenAt).toLocaleTimeString()}` : ''}`,
              status: i.status,
              date: i.takenAt || i.scheduledDate,
              link: '/dashboard/medicines',
            }))
          )
      );
    }

    // 4. Appointments
    if (!activityType || activityType === 'all' || activityType === 'appointment') {
      const where = { userId: user.id };
      const d = dateFilter('appointmentDate');
      if (d) where.appointmentDate = d;
      promises.push(
        prisma.appointment
          .findMany({ where, orderBy: { appointmentDate: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'APPOINTMENT',
              title: `Visit: ${i.doctorName}`,
              description: `${i.reason} at ${i.clinicOrHospital} (${i.appointmentTime})`,
              status: i.followUpStatus,
              date: i.appointmentDate,
              link: '/dashboard/appointments',
            }))
          )
      );
    }

    // 5. Health Measurements
    if (!activityType || activityType === 'all' || activityType === 'measurement') {
      const where = { userId: user.id };
      const d = dateFilter('recordedAt');
      if (d) where.recordedAt = d;
      promises.push(
        prisma.healthMeasurement
          .findMany({ where, orderBy: { recordedAt: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'MEASUREMENT',
              title: `${i.type.replace('_', ' ')}: ${i.type === 'BLOOD_PRESSURE' ? `${i.systolic || i.value}/${i.diastolic}` : i.value} ${i.unit}`,
              description: `${i.context ? `Context: ${i.context} • ` : ''}${i.notes || 'Recorded vital observation'}`,
              date: i.recordedAt,
              link: '/dashboard/measurements',
            }))
          )
      );
    }

    // 6. Nutrition Entries
    if (!activityType || activityType === 'all' || activityType === 'nutrition') {
      const where = { userId: user.id };
      const d = dateFilter('date');
      if (d) where.date = d;
      promises.push(
        prisma.nutritionEntry
          .findMany({ where, orderBy: { date: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'NUTRITION',
              title: `${i.mealCategory}: ${i.foodName}`,
              description: `${i.calories} kcal • ${i.protein}g protein, ${i.carbohydrates}g carbs, ${i.fat}g fat`,
              date: i.date,
              link: '/dashboard/nutrition',
            }))
          )
      );
    }

    // 7. Water Intake
    if (!activityType || activityType === 'all' || activityType === 'water') {
      const where = { userId: user.id };
      const d = dateFilter('date');
      if (d) where.date = d;
      promises.push(
        prisma.waterIntake
          .findMany({ where, orderBy: { date: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'WATER',
              title: `Hydration: +${i.amountMl} ml`,
              description: i.notes || 'Logged hydration entry',
              date: i.date,
              link: '/dashboard/water',
            }))
          )
      );
    }

    // 8. Sleep Records
    if (!activityType || activityType === 'all' || activityType === 'sleep') {
      const where = { userId: user.id };
      const d = dateFilter('date');
      if (d) where.date = d;
      promises.push(
        prisma.sleepRecord
          .findMany({ where, orderBy: { date: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'SLEEP',
              title: `Sleep: ${(i.durationMinutes / 60).toFixed(1)} hrs (${i.quality})`,
              description: `Bedtime: ${new Date(i.bedtime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Awakenings: ${i.nightAwakenings}`,
              date: i.date,
              link: '/dashboard/sleep',
            }))
          )
      );
    }

    // 9. Journal Entries
    if (!activityType || activityType === 'all' || activityType === 'journal') {
      const where = { userId: user.id };
      const d = dateFilter('entryDate');
      if (d) where.entryDate = d;
      promises.push(
        prisma.journalEntry
          .findMany({ where, orderBy: { entryDate: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'JOURNAL',
              title: i.title,
              description: i.content,
              mood: i.mood,
              wellnessNotes: i.wellnessNotes,
              date: i.entryDate,
              link: '/dashboard/journal',
            }))
          )
      );
    }

    // 10. Goals
    if (!activityType || activityType === 'all' || activityType === 'goal') {
      const where = { userId: user.id };
      promises.push(
        prisma.healthGoal
          .findMany({ where, orderBy: { createdAt: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'GOAL',
              title: `Goal: ${i.title}`,
              description: `${i.progress}% completed • ${i.category}${i.isCompleted ? ' (Achieved!)' : ''}`,
              date: i.createdAt,
              link: '/dashboard/goals',
            }))
          )
      );
    }

    // 11. Documents
    if (!activityType || activityType === 'all' || activityType === 'document') {
      const where = { userId: user.id };
      promises.push(
        prisma.healthDocument
          .findMany({ where, orderBy: { createdAt: 'desc' }, take: limit })
          .then((items) =>
            items.map((i) => ({
              id: i.id,
              type: 'DOCUMENT',
              title: `Document: ${i.title}`,
              description: `${i.category} • ${i.facilityName || 'Uploaded to vault'}`,
              date: i.documentDate || i.createdAt,
              link: '/dashboard/documents',
            }))
          )
      );
    }

    const results = await Promise.all(promises);
    let combined = results.flat();

    // Search filter if provided
    if (search) {
      combined = combined.filter(
        (item) =>
          item.title?.toLowerCase().includes(search) ||
          item.description?.toLowerCase().includes(search)
      );
    }

    // Sort chronologically (newest or oldest first)
    combined.sort((a, b) => {
      const diff = new Date(a.date).getTime() - new Date(b.date).getTime();
      return sortOrder === 'asc' ? diff : -diff;
    });

    const total = combined.length;
    const skip = (page - 1) * limit;
    const paged = combined.slice(skip, skip + limit);

    return NextResponse.json(
      {
        timeline: paged,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    console.error('Fetch timeline error:', error?.code || error?.message || 'Unexpected error');
    return NextResponse.json({ error: 'Failed to retrieve timeline' }, { status: 500, headers: NO_STORE_HEADERS });
  }
}

export const GET = withMonitoring(handleGET, { module: 'timeline', route: '/api/journey/timeline' });
