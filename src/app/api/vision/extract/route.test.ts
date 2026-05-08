import { describe, expect, it, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/vision/extract/route';

describe('vision extract route', () => {
  beforeEach(() => vi.unstubAllEnvs());

  it('returns 400 when imageBase64 missing', async () => {
    const req = new Request('http://localhost/api/vision/extract', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: { 'Content-Type': 'application/json' },
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
  });

  it('returns fallback extraction when key missing', async () => {
    const req = new Request('http://localhost/api/vision/extract', {
      method: 'POST',
      body: JSON.stringify({ imageBase64: 'abc' }),
      headers: { 'Content-Type': 'application/json' },
    });
    const res = await POST(req as never);
    const data = await res.json();
    expect(data.status).toBe('review_required');
  });
});
