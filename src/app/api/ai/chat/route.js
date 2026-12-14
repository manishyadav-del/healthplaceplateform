import { NextResponse } from 'next/server';

const GONE_HEADERS = { 'Cache-Control': 'no-store' };

function retiredResponse() {
  return NextResponse.json(
    { error: 'AI features have been retired from HealthHub.' },
    { status: 410, headers: GONE_HEADERS }
  );
}

export async function GET() {
  return retiredResponse();
}

export async function POST() {
  return retiredResponse();
}

export async function PUT() {
  return retiredResponse();
}

export async function DELETE() {
  return retiredResponse();
}
