import { describe, expect, it, vi, beforeEach } from 'vitest';
import { GET } from '@/app/api/weather/route';

describe('weather route', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns 400 without destination', async () => {
    const req = new Request('http://localhost/api/weather');
    const res = await GET(req as never);
    expect(res.status).toBe(400);
  });

  it('returns fallback when key missing', async () => {
    const req = new Request('http://localhost/api/weather?destination=Hyderabad');
    const res = await GET(req as never);
    const data = await res.json();
    expect(data.source).toBe('fallback');
  });

  it('returns weather data when external calls succeed', async () => {
    vi.stubEnv('GOOGLE_MAPS_API_KEY', 'x');
    vi.stubGlobal(
      'fetch',
      vi.fn()
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            results: [{ geometry: { location: { lat: 17.385, lng: 78.4867 } }, formatted_address: 'Hyderabad' }],
            status: 'OK',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            weatherCondition: { description: { text: 'Rain' }, type: 'RAIN' },
            temperature: { degrees: 27, unit: 'CELSIUS' },
            precipitation: { probability: { percent: 70 } },
          }),
        }),
    );

    const req = new Request('http://localhost/api/weather?destination=Hyderabad');
    const res = await GET(req as never);
    const data = await res.json();
    expect(data.source).toBe('google-weather-api');
    expect(data.alert).toBe(true);
  });
});
