import prisma from '@/lib/db';
import { DEFAULT_COMMUNITY_PAGE_SETTINGS } from '@/lib/community/directory';

/** Returns the singleton settings row, falling back to defaults if the table is empty. */
export async function getCommunityPageSettings() {
  const row = await prisma.communityPageSetting.findUnique({ where: { id: 'main' } });
  if (!row) return { ...DEFAULT_COMMUNITY_PAGE_SETTINGS };
  return Object.fromEntries(
    Object.keys(DEFAULT_COMMUNITY_PAGE_SETTINGS).map((key) => [key, row[key]])
  );
}
