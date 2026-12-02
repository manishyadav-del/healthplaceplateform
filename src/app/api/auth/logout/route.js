import { withMonitoring } from '@/lib/monitoring/instrument';
import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/auth';

async function handlePOST() {
  try {
    await clearSessionCookie();
    return NextResponse.json({ message: 'Logged out successfully' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to log out' }, { status: 500 });
  }
}

export const POST = withMonitoring(handlePOST, { module: 'auth', route: '/api/auth/logout' });
