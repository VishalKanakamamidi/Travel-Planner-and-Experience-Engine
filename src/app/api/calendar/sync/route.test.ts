import { describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/calendar/sync/route';

describe('calendar sync route', () => {
  it('returns 400 when events missing', async () => {
    const req = new Request('http://localhost/api/calendar/sync', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: { 'Content-Type': 'application/json' },
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
  });

  it('returns 400 when accessToken missing', async () => {
    const req = new Request('http://localhost/api/calendar/sync', {
      method: 'POST',
      body: JSON.stringify({ events: [{ summary: 'a', start: { dateTime: new Date().toISOString() }, end: { dateTime: new Date().toISOString() } }] }),
      headers: { 'Content-Type': 'application/json' },
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
  });

  it('syncs events successfully with mocked google response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'evt1', htmlLink: 'http://x' }) }));

    const req = new Request('http://localhost/api/calendar/sync', {
      method: 'POST',
      body: JSON.stringify({
        accessToken: 'token',
        events: [{ summary: 'Trip', start: { dateTime: new Date().toISOString() }, end: { dateTime: new Date().toISOString() } }],
      }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await POST(req as never);
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.synced).toBe(1);
    vi.unstubAllGlobals();
  });
});
