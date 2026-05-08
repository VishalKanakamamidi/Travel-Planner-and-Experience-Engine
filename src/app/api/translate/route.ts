import { NextRequest, NextResponse } from 'next/server';
import { getOptionalServerEnv } from '@/lib/env';

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => null);
  const text = payload?.text;
  const targetLanguage = payload?.targetLanguage;

  if (!text || !targetLanguage) {
    return NextResponse.json({ error: 'text and targetLanguage are required' }, { status: 400 });
  }

  const key = getOptionalServerEnv('GOOGLE_TRANSLATE_API_KEY');

  if (!key) {
    return NextResponse.json(
      {
        translatedText: text,
        source: 'fallback',
        message: 'GOOGLE_TRANSLATE_API_KEY is not configured. Returning source text.',
      },
      { status: 200 },
    );
  }

  return NextResponse.json({
    translatedText: text,
    source: 'google-translate-pending',
    message: 'Translate key detected. Wire outbound translation call in this route.',
  });
}
