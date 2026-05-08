import { describe, expect, it, vi, beforeEach } from 'vitest';
import { GET } from '@/app/api/places/route';

describe('places route', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns 400 without destination', async () => {
    const req = new Request('http://localhost/api/places');
    const res = await GET(req as never);
    expect(res.status).toBe(400);
  });

  it('returns fallback when key missing', async () => {
    const req = new Request('http://localhost/api/places?destination=Hyderabad');
    const res = await GET(req as never);
    const data = await res.json();
    expect(data.source).toContain('fallback');
  });

  it('returns mapped place items when fetch succeeds', async () => {
    vi.stubEnv('GOOGLE_MAPS_API_KEY', 'x');
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          places: [
            {
              id: 'p1',
              displayName: { text: 'Charminar' },
              formattedAddress: 'Hyderabad',
              rating: 4.5,
              types: ['tourist_attraction'],
            },
          ],
        }),
      }),
    );

    const req = new Request('http://localhost/api/places?destination=Hyderabad');
    const res = await GET(req as never);
    const data = await res.json();
    expect(data.source).toBe('google-places-api');
    expect(data.items.length).toBeGreaterThan(0);
  });
});
