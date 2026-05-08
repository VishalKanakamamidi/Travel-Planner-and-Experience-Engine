import { NextRequest, NextResponse } from 'next/server';
import { getOptionalServerEnv } from '@/lib/env';

export async function POST(request: NextRequest) {
  const payload = await request.json().catch(() => null);
  const imageBase64 = payload?.imageBase64;

  if (!imageBase64) {
    return NextResponse.json({ error: 'imageBase64 is required' }, { status: 400 });
  }

  const key = getOptionalServerEnv('GOOGLE_VISION_API_KEY');

  if (!key) {
    return NextResponse.json(
      {
        status: 'review_required',
        extracted: {
          merchant: 'Not available',
          amount: 0,
          date: 'Not available',
          notes: 'GOOGLE_VISION_API_KEY missing. OCR call not executed.',
        },
      },
      { status: 200 },
    );
  }

  return NextResponse.json({
    status: 'review_required',
    extracted: {
      merchant: 'Pending Vision API integration',
      amount: 0,
      date: 'Pending',
      notes: 'Vision key is configured. Wire external OCR call in this route.',
    },
  });
}
