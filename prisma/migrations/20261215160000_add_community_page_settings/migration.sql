ALTER TABLE "Community"
ADD COLUMN "iconUrl" TEXT,
ADD COLUMN "accentColor" TEXT NOT NULL DEFAULT 'green';

CREATE TABLE "CommunityPageSetting" (
    "id" TEXT NOT NULL DEFAULT 'main',
    "heroTitle" TEXT NOT NULL DEFAULT 'Find Your Community',
    "heroSubtitle" TEXT NOT NULL DEFAULT 'Navigate and manage your health with confidence and solidarity. Dive into discussions, ask questions, and gain insights from others like you. Build meaningful relationships and make a difference.',
    "heroImageUrl" TEXT,
    "searchHeading" TEXT NOT NULL DEFAULT 'Search for a community',
    "searchPlaceholder" TEXT NOT NULL DEFAULT 'Start typing to see suggestions',
    "showCategoryFilters" BOOLEAN NOT NULL DEFAULT true,
    "showMemberCount" BOOLEAN NOT NULL DEFAULT true,
    "initialVisibleCount" INTEGER NOT NULL DEFAULT 6,
    "joinLabel" TEXT NOT NULL DEFAULT 'Join',
    "joinedLabel" TEXT NOT NULL DEFAULT 'Joined',
    "viewAllLabel" TEXT NOT NULL DEFAULT 'View all Communities',
    "showFewerLabel" TEXT NOT NULL DEFAULT 'Show fewer communities',
    "ctaText" TEXT NOT NULL DEFAULT 'Personalize your health journey with supportive peer connections on HealthHub',
    "ctaButtonLabel" TEXT NOT NULL DEFAULT 'Join now',
    "ctaButtonHref" TEXT NOT NULL DEFAULT '/register',
    "ctaMemberButtonLabel" TEXT NOT NULL DEFAULT 'Open Community Feed',
    "ctaMemberButtonHref" TEXT NOT NULL DEFAULT '/community/feed',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityPageSetting_pkey" PRIMARY KEY ("id")
);
