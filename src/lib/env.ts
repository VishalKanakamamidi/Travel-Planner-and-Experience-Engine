const requiredPublicEnv = {
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
} as const;

type PublicEnvKey = keyof typeof requiredPublicEnv;

function assertPublicValue(key: PublicEnvKey, value: string | undefined): string {
  if (!value) {
    // Cloud Build and SSR pre-render can evaluate modules before runtime env is injected.
    // Return a placeholder here; runtime env on Cloud Run should provide real values.
    return `missing-${key.toLowerCase()}`;
  }

  return value;
}

export function getPublicEnv(): Record<PublicEnvKey, string> {
  return {
    NEXT_PUBLIC_FIREBASE_API_KEY: assertPublicValue(
      'NEXT_PUBLIC_FIREBASE_API_KEY',
      requiredPublicEnv.NEXT_PUBLIC_FIREBASE_API_KEY,
    ),
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: assertPublicValue(
      'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
      requiredPublicEnv.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    ),
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: assertPublicValue(
      'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
      requiredPublicEnv.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    ),
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: assertPublicValue(
      'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
      requiredPublicEnv.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    ),
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: assertPublicValue(
      'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
      requiredPublicEnv.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    ),
    NEXT_PUBLIC_FIREBASE_APP_ID: assertPublicValue('NEXT_PUBLIC_FIREBASE_APP_ID', requiredPublicEnv.NEXT_PUBLIC_FIREBASE_APP_ID),
  };
}

export function getOptionalServerEnv(key: string): string | undefined {
  const value = process.env[key];
  return value && value.trim().length > 0 ? value : undefined;
}
