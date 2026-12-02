import prisma from '@/lib/db';

export const ALLOWED_PERSONAL_CATEGORIES = [
  'symptoms',
  'measurements',
  'nutrition',
  'hydration',
  'sleep',
  'medicines',
  'appointments',
  'journal',
];

const CATEGORY_KEYWORDS = {
  symptoms: ['symptom', 'pain', 'ache', 'fatigue', 'fever', 'nausea', 'reflux', 'dizzy', 'health', 'summary'],
  measurements: ['blood pressure', 'bp', 'systolic', 'diastolic', 'weight', 'glucose', 'sugar', 'heart rate', 'pulse', 'measurement', 'vitals', 'summary'],
  nutrition: ['food', 'meal', 'calorie', 'protein', 'carb', 'fat', 'fibre', 'fiber', 'diet', 'nutrition', 'eat', 'summary'],
  hydration: ['water', 'hydration', 'fluid', 'drink', 'dehydrat', 'ml', 'summary'],
  sleep: ['sleep', 'nap', 'insomnia', 'rest', 'wake', 'bedtime', 'duration', 'summary'],
  medicines: ['medicine', 'medication', 'pill', 'drug', 'dose', 'dosage', 'taking', 'summary'],
  appointments: ['appointment', 'doctor', 'visit', 'clinic', 'checkup', 'schedule', 'summary'],
  journal: ['journal', 'mood', 'diary', 'feeling', 'stress', 'note', 'summary'],
};

function isCategoryRelevant(category, questionLower, includeAllAuthorized) {
  if (includeAllAuthorized) return true;
  const kws = CATEGORY_KEYWORDS[category] || [];
  return kws.some((kw) => questionLower.includes(kw));
}

/**
 * Retrieves strictly scoped, summarized personal records ONLY for categories
 * explicitly consented to by the authenticated user. Disabled by default.
 */
export async function retrieveConsentedPersonalContext(userId, consentedCategories = [], question = '') {
  if (!userId || !Array.isArray(consentedCategories) || consentedCategories.length === 0) {
    return { usedPersonalContext: false, usedCategories: [], summaryText: '' };
  }

  const validConsented = consentedCategories.filter((c) => ALLOWED_PERSONAL_CATEGORIES.includes(c));
  if (validConsented.length === 0) {
    return { usedPersonalContext: false, usedCategories: [], summaryText: '' };
  }

  const qLower = String(question || '').toLowerCase();
  const isBroadSummary =
    /\b(my\s+health|my\s+records|my\s+data|summarize|overview|progress|trend)\b/i.test(qLower);

  const sections = [];
  const usedCategories = [];

  if (validConsented.includes('measurements') && isCategoryRelevant('measurements', qLower, isBroadSummary)) {
    const rows = await prisma.healthMeasurement.findMany({
      where: { userId },
      orderBy: { recordedAt: 'desc' },
      take: 4,
      select: { type: true, value: true, systolic: true, diastolic: true, unit: true, recordedAt: true },
    });
    if (rows.length > 0) {
      usedCategories.push('measurements');
      const items = rows.map((r) =>
        r.type === 'BLOOD_PRESSURE'
          ? `BP ${r.systolic}/${r.diastolic} ${r.unit || 'mmHg'} (${r.recordedAt.toISOString().slice(0, 10)})`
          : `${r.type}: ${r.value} ${r.unit || ''} (${r.recordedAt.toISOString().slice(0, 10)})`
      );
      sections.push(`Recent Measurements: ${items.join('; ')}`);
    }
  }

  if (validConsented.includes('symptoms') && isCategoryRelevant('symptoms', qLower, isBroadSummary)) {
    const rows = await prisma.symptom.findMany({
      where: { userId },
      orderBy: { onsetDate: 'desc' },
      take: 4,
      select: { name: true, severity: true, status: true, onsetDate: true },
    });
    if (rows.length > 0) {
      usedCategories.push('symptoms');
      const items = rows.map(
        (r) => `${r.name} (severity ${r.severity}, ${r.status}, ${r.onsetDate.toISOString().slice(0, 10)})`
      );
      sections.push(`Recent Symptoms: ${items.join('; ')}`);
    }
  }

  if (validConsented.includes('nutrition') && isCategoryRelevant('nutrition', qLower, isBroadSummary)) {
    const rows = await prisma.nutritionEntry.findMany({
      where: { userId },
      orderBy: { loggedAt: 'desc' },
      take: 4,
      select: { mealType: true, foodName: true, calories: true, proteinGrams: true, loggedAt: true },
    });
    if (rows.length > 0) {
      usedCategories.push('nutrition');
      const items = rows.map(
        (r) => `${r.mealType}: ${r.foodName} (${Math.round(r.calories)} kcal, ${Math.round(r.proteinGrams)}g protein)`
      );
      sections.push(`Recent Nutrition: ${items.join('; ')}`);
    }
  }

  if (validConsented.includes('hydration') && isCategoryRelevant('hydration', qLower, isBroadSummary)) {
    const rows = await prisma.waterIntake.findMany({
      where: { userId },
      orderBy: { loggedAt: 'desc' },
      take: 4,
      select: { amountMl: true, beverageType: true, loggedAt: true },
    });
    if (rows.length > 0) {
      usedCategories.push('hydration');
      const totalMl = rows.reduce((acc, r) => acc + r.amountMl, 0);
      sections.push(`Recent Hydration: ${rows.length} recent logs totaling ${totalMl} ml`);
    }
  }

  if (validConsented.includes('sleep') && isCategoryRelevant('sleep', qLower, isBroadSummary)) {
    const rows = await prisma.sleepRecord.findMany({
      where: { userId },
      orderBy: { wakeTime: 'desc' },
      take: 4,
      select: { durationMinutes: true, quality: true, isNap: true, wakeTime: true },
    });
    if (rows.length > 0) {
      usedCategories.push('sleep');
      const items = rows.map(
        (r) =>
          `${r.isNap ? 'Nap' : 'Sleep'} ${(r.durationMinutes / 60).toFixed(1)}h (${r.quality}, ${r.wakeTime
            .toISOString()
            .slice(0, 10)})`
      );
      sections.push(`Recent Sleep: ${items.join('; ')}`);
    }
  }

  if (validConsented.includes('medicines') && isCategoryRelevant('medicines', qLower, isBroadSummary)) {
    const rows = await prisma.medicine.findMany({
      where: { userId, isActive: true },
      take: 5,
      select: { name: true, dosage: true, frequency: true },
    });
    if (rows.length > 0) {
      usedCategories.push('medicines');
      const items = rows.map((r) => `${r.name} (${r.dosage}, ${r.frequency})`);
      sections.push(`Active Tracked Medicines: ${items.join('; ')}`);
    }
  }

  if (validConsented.includes('appointments') && isCategoryRelevant('appointments', qLower, isBroadSummary)) {
    const rows = await prisma.appointment.findMany({
      where: { userId },
      orderBy: { appointmentDate: 'desc' },
      take: 3,
      select: { title: true, doctorName: true, status: true, appointmentDate: true },
    });
    if (rows.length > 0) {
      usedCategories.push('appointments');
      const items = rows.map(
        (r) => `${r.title} (${r.status}, ${r.appointmentDate.toISOString().slice(0, 10)})`
      );
      sections.push(`Recent/Upcoming Appointments: ${items.join('; ')}`);
    }
  }

  if (validConsented.includes('journal') && isCategoryRelevant('journal', qLower, isBroadSummary)) {
    const rows = await prisma.journalEntry.findMany({
      where: { userId },
      orderBy: { entryDate: 'desc' },
      take: 3,
      select: { title: true, moodScore: true, entryDate: true },
    });
    if (rows.length > 0) {
      usedCategories.push('journal');
      const items = rows.map(
        (r) => `${r.title} (mood ${r.moodScore ?? 'N/A'}/10, ${r.entryDate.toISOString().slice(0, 10)})`
      );
      sections.push(`Recent Journal Entries: ${items.join('; ')}`);
    }
  }

  if (sections.length === 0) {
    return { usedPersonalContext: false, usedCategories: [], summaryText: '' };
  }

  return {
    usedPersonalContext: true,
    usedCategories,
    summaryText: sections.join('\n'),
  };
}
