// Shared config for the public community directory and its admin controls.

export const COMMUNITY_ICON_KEYS = [
  'HeartPulse',
  'Brain',
  'Activity',
  'Sparkles',
  'Droplets',
  'Stethoscope',
  'Users',
  'Heart',
  'Shield',
  'Apple',
  'Baby',
  'Bone',
  'Eye',
  'Pill',
  'Moon',
  'Dumbbell',
];

export const COMMUNITY_ACCENTS = {
  green: { label: 'Green', color: '#1D7650', bg: '#E8F5E9' },
  red: { label: 'Red', color: '#D9534F', bg: '#FDECEC' },
  amber: { label: 'Amber', color: '#E8A23A', bg: '#FEF5E7' },
  blue: { label: 'Blue', color: '#3B6E9C', bg: '#EBF3FA' },
  orange: { label: 'Orange', color: '#D97757', bg: '#FDF0EB' },
  teal: { label: 'Teal', color: '#1B8A93', bg: '#E6F6F7' },
  purple: { label: 'Purple', color: '#7A5AC7', bg: '#F1ECFB' },
};

export const COMMUNITY_ACCENT_KEYS = Object.keys(COMMUNITY_ACCENTS);

export const DEFAULT_COMMUNITY_PAGE_SETTINGS = {
  heroTitle: 'Find Your Community',
  heroSubtitle:
    'Navigate and manage your health with confidence and solidarity. Dive into discussions, ask questions, and gain insights from others like you. Build meaningful relationships and make a difference.',
  heroImageUrl: null,
  searchHeading: 'Search for a community',
  searchPlaceholder: 'Start typing to see suggestions',
  showCategoryFilters: true,
  showMemberCount: true,
  initialVisibleCount: 6,
  joinLabel: 'Join',
  joinedLabel: 'Joined',
  viewAllLabel: 'View all Communities',
  showFewerLabel: 'Show fewer communities',
  ctaText: 'Personalize your health journey with supportive peer connections on HealthHub',
  ctaButtonLabel: 'Join now',
  ctaButtonHref: '/register',
  ctaMemberButtonLabel: 'Open Community Feed',
  ctaMemberButtonHref: '/community/feed',
};

/** 97000 -> "97K+", 1200000 -> "1.2M+", 850 -> "850" */
export function formatMemberCount(count) {
  const n = Number(count) || 0;
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M+`;
  if (n >= 1_000) return `${Math.floor(n / 1_000)}K+`;
  return String(n);
}

/** Only allow same-site paths or http(s) URLs for admin-provided links/images. */
export function isSafeUrl(value) {
  if (!value) return true;
  return /^\/(?!\/)/.test(value) || /^https?:\/\//i.test(value);
}
