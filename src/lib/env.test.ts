import { describe, expect, it, vi, beforeEach } from 'vitest';
import { getOptionalServerEnv, getPublicEnv } from '@/lib/env';

describe('env helpers', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns optional env when present', () => {
    vi.stubEnv('SAMPLE_KEY', 'value');
    expect(getOptionalServerEnv('SAMPLE_KEY')).toBe('value');
  });

  it('returns undefined optional env when blank', () => {
    vi.stubEnv('SAMPLE_KEY', '');
    expect(getOptionalServerEnv('SAMPLE_KEY')).toBeUndefined();
  });

  it('returns public env map', () => {
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_API_KEY', 'a');
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'b');
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_PROJECT_ID', 'c');
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET', 'd');
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID', 'e');
    vi.stubEnv('NEXT_PUBLIC_FIREBASE_APP_ID', 'f');

    const env = getPublicEnv();
    expect(env.NEXT_PUBLIC_FIREBASE_API_KEY).toBeTypeOf('string');
    expect(env.NEXT_PUBLIC_FIREBASE_PROJECT_ID).toBe('c');
  });
});
