# Travel Planning & Experience Engine

A Next.js application that plans trips dynamically using user preferences, constraints, and replanning signals.

## Features

- Constraint-based itinerary generation (`budget`, `pace`, `family-friendly`, `wheelchair`, `vegetarian`).
- Dynamic dashboard experience for trip planning and instant engine feedback.
- Weather-aware replan mode that swaps weather-sensitive activities.
- Google integration scaffolds for:
  - Calendar sync
  - Weather trigger route
  - Translate phrase route
  - Vision OCR extraction route
- Firebase Auth + Firestore bootstrap.
- Secure environment validation and secret-safe config structure.

## Secure Configuration

Use `.env.local` for local development and keep secrets out of source code.

1. Copy `.env.example` to `.env.local`.
2. Fill in your Firebase public values (`NEXT_PUBLIC_*`).
3. Fill server-only keys for Google/Weather integrations.
4. In production, store server secrets in Google Secret Manager and inject into Cloud Run.

## Scripts

```bash
npm run dev
npm run lint
npm run test
npm run build
```

## Testing

- Unit tests: planner engine (`src/lib/planner/engine.test.ts`)
- UI tests: dashboard render baseline (`src/app/dashboard/page.test.tsx`)

## Architecture Notes

- `src/lib/env.ts`: strict env access
- `src/lib/planner/*`: domain logic for itinerary and replanning
- `src/app/dashboard/*`: main problem-statement implementation
- `src/app/api/*`: integration entry points with safe fallbacks
