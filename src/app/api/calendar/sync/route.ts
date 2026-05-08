import { NextRequest, NextResponse } from 'next/server';

interface CalendarEventInput {
  summary: string;
  description?: string;
  location?: string;
  start: { dateTime: string };
  end: { dateTime: string };
}

interface SyncRequestBody {
  accessToken?: string;
  events?: CalendarEventInput[];
}

export async function POST(request: NextRequest) {
  const payload = (await request.json().catch(() => null)) as SyncRequestBody | null;

  if (!payload || !Array.isArray(payload.events) || payload.events.length === 0) {
    return NextResponse.json({ error: 'events[] is required' }, { status: 400 });
  }

  if (!payload.accessToken) {
    return NextResponse.json(
      {
        error: 'accessToken is required',
      },
      { status: 400 },
    );
  }

  try {
    const createdEvents = await Promise.all(
      payload.events.map(async (event) => {
        const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${payload.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            summary: event.summary,
            description: event.description,
            location: event.location,
            start: event.start,
            end: event.end,
          }),
          cache: 'no-store',
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Calendar event create failed (${response.status}): ${errorText}`);
        }

        const data = (await response.json()) as { id?: string; htmlLink?: string };
        return { id: data.id ?? null, htmlLink: data.htmlLink ?? null };
      }),
    );

    return NextResponse.json({
      synced: createdEvents.length,
      events: createdEvents,
      message: 'Calendar events created successfully.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown calendar sync error';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
