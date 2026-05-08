import { NextRequest, NextResponse } from 'next/server';
import { getOptionalServerEnv } from '@/lib/env';

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => null);

  if (!payload || !Array.isArray(payload.events) || payload.events.length === 0) {
    return NextResponse.json({ error: 'events[] is required' }, { status: 400 });
  }

  const clientId = getOptionalServerEnv('GOOGLE_CLIENT_ID');
  const clientSecret = getOptionalServerEnv('GOOGLE_CLIENT_SECRET');

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      {
        error: 'Google Calendar is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in server environment.',
      },
      { status: 503 },
    );
  }

  return NextResponse.json({
    synced: payload.events.length,
    message: 'Calendar sync scaffold is active. Connect OAuth token flow to create events.',
  });
}
