import { describe, expect, it, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/translate/route';

describe('translate route', () => {
  beforeEach(() => vi.unstubAllEnvs());

  it('returns 400 for invalid payload', async () => {
    const req = new Request('http://localhost/api/translate', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const res = await POST(req as never);
    expect(res.status).toBe(400);
  });

  it('returns fallback when key missing', async () => {
    const req = new Request('http://localhost/api/translate', {
      method: 'POST',
      body: JSON.stringify({ text: 'hello', targetLanguage: 'es' }),
      headers: { 'Content-Type': 'application/json' },
    });

    const res = await POST(req as never);
    const data = await res.json();
    expect(data.source).toBe('fallback');
    expect(data.translatedText).toBe('hello');
  });
});
