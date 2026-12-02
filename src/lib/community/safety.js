export const COMMUNITY_CATEGORIES = [
  'General Wellness',
  'Chronic Conditions',
  'Cancer Support',
  'Digestive Health',
  'Mental Wellbeing',
  'Nutrition',
  'Fitness and Recovery',
  'Caregiver Support',
  'Lifestyle and Prevention',
];

export const POST_TYPES = [
  'TEXT',
  'EXPERIENCE',
  'QUESTION',
  'RECOVERY_STORY',
  'EDUCATION',
  'DISCUSSION',
];

export const REPORT_CATEGORIES = [
  'HARASSMENT',
  'SPAM',
  'MISINFORMATION',
  'DANGEROUS_MEDICAL_ADVICE',
  'PRIVACY_VIOLATION',
  'ABUSE',
  'OTHER',
];

const IMPERSONATION_OR_DANGER_PATTERNS = [
  /\b(as\s+your\s+doctor|i\s+am\s+your\s+physician|medical\s+prescription)\b/i,
  /\b(stop\s+taking\s+all\s+your\s+(prescribed\s+)?medications?)\b/i,
  /\b(guaranteed\s+cure\s+for\s+cancer)\b/i,
];

export function sanitizePlainText(text) {
  return String(text || '')
    .replace(/<[^>]*>/g, '')
    .trim();
}

export function validateCommunityContent(text) {
  const clean = sanitizePlainText(text);
  for (const pattern of IMPERSONATION_OR_DANGER_PATTERNS) {
    if (pattern.test(clean)) {
      return {
        valid: false,
        reason:
          'Content appears to impersonate a medical professional or give dangerous unverified medical directives. Please share personal experiences without prescribing or advising stopping treatment.',
      };
    }
  }
  return { valid: true, clean };
}

/**
 * Sanitizes explicitly user-selected journey snippets for preview/sharing.
 * Never accepts or exposes attached medical documents or raw DB records.
 */
export function sanitizeSharedJourney(sharedJourney) {
  if (!sharedJourney || !Array.isArray(sharedJourney.items) || sharedJourney.items.length === 0) {
    return null;
  }

  const ALLOWED_SHARE_CATEGORIES = new Set([
    'symptoms',
    'measurements',
    'medications',
    'nutrition',
    'hydration',
    'sleep',
    'milestones',
    'journal',
  ]);

  const sanitizedItems = sharedJourney.items
    .filter((item) => item && ALLOWED_SHARE_CATEGORIES.has(item.category))
    .slice(0, 6)
    .map((item) => ({
      category: item.category,
      label: sanitizePlainText(item.label).slice(0, 80),
      summary: sanitizePlainText(item.summary).slice(0, 240),
    }));

  if (sanitizedItems.length === 0) return null;

  return {
    explicitlyShared: true,
    sharedAt: new Date().toISOString(),
    items: sanitizedItems,
  };
}
