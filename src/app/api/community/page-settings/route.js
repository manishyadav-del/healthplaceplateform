import { NextResponse } from 'next/server';
import { getCommunityPageSettings } from '@/lib/community/pageSettings';
import { DEFAULT_COMMUNITY_PAGE_SETTINGS } from '@/lib/community/directory';

export async function GET() {
  try {
    const settings = await getCommunityPageSettings();
    return NextResponse.json(
      { settings },
      { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=120' } }
    );
  } catch (error) {
    console.error('Community page settings GET error:', error);
    // The page must still render if the settings table is unavailable.
    return NextResponse.json({ settings: DEFAULT_COMMUNITY_PAGE_SETTINGS });
  }
}
