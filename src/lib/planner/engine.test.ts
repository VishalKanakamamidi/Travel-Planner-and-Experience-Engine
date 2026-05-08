import { describe, expect, it } from 'vitest';
import { applyWeatherReplan, generateItinerary } from '@/lib/planner/engine';
import { PlaceCandidate, PlannerInput } from '@/lib/planner/types';

const baseInput: PlannerInput = {
  destination: 'Hyderabad',
  startDate: '2026-05-10',
  endDate: '2026-05-12',
  budget: 250,
  pace: 'balanced',
  interests: ['culture', 'food'],
  constraints: {
    maxActivitiesPerDay: 2,
    familyFriendly: true,
    wheelchairAccess: false,
    vegetarianOnly: false,
  },
};

const liveCandidates: PlaceCandidate[] = [
  {
    id: 'place-1',
    title: 'Salar Jung Museum',
    type: 'culture',
    estimatedCost: 20,
    durationHours: 2,
    weatherSensitive: false,
    rationale: 'A rich museum visit with destination-specific cultural depth.',
    address: 'Darulshifa, Hyderabad',
    rating: 4.6,
  },
  {
    id: 'place-2',
    title: 'Shilparamam Food Walk',
    type: 'food',
    estimatedCost: 30,
    durationHours: 2,
    weatherSensitive: false,
    rationale: 'Local food stalls and regional specialties.',
    address: 'Hitech City, Hyderabad',
    rating: 4.4,
  },
];

describe('planner engine', () => {
  it('generates itinerary items within budget', () => {
    const result = generateItinerary(baseInput);
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.totalEstimatedCost).toBeLessThanOrEqual(baseInput.budget);
  });

  it('uses live candidates when provided', () => {
    const result = generateItinerary(baseInput, liveCandidates);
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.explanation).toContain('real destination places');
    expect(result.items.some((item) => item.title === 'Salar Jung Museum')).toBe(true);
  });

  it('falls back to default templates when live candidates are empty', () => {
    const result = generateItinerary(baseInput, []);
    expect(result.explanation).toContain('smart default templates');
    expect(result.items.some((item) => item.title === 'City Walking Tour')).toBe(true);
  });

  it('respects max activities per day constraint upper bound', () => {
    const input: PlannerInput = {
      ...baseInput,
      constraints: {
        ...baseInput.constraints,
        maxActivitiesPerDay: 1,
      },
    };

    const result = generateItinerary(input);
    const dayCounts = result.items.reduce<Record<number, number>>((acc, item) => {
      acc[item.day] = (acc[item.day] ?? 0) + 1;
      return acc;
    }, {});

    expect(Object.values(dayCounts).every((count) => count <= 1)).toBe(true);
  });

  it('produces lower total cost for relaxed pace than intense pace', () => {
    const relaxed = generateItinerary({ ...baseInput, pace: 'relaxed' });
    const intense = generateItinerary({ ...baseInput, pace: 'intense' });

    expect(relaxed.totalEstimatedCost).toBeLessThanOrEqual(intense.totalEstimatedCost);
  });

  it('keeps total cost at 0 if budget is 0', () => {
    const result = generateItinerary({ ...baseInput, budget: 0 });
    expect(result.totalEstimatedCost).toBe(0);
    expect(result.items.length).toBe(0);
  });

  it('applies weather replan only for weather-sensitive activities', () => {
    const items = [
      {
        id: 'outdoor-1',
        day: 1,
        title: 'Lake Walk',
        type: 'outdoor' as const,
        estimatedCost: 15,
        durationHours: 2,
        weatherSensitive: true,
        rationale: 'Good for sunset.',
      },
      {
        id: 'indoor-1',
        day: 1,
        title: 'Art Gallery Visit',
        type: 'culture' as const,
        estimatedCost: 18,
        durationHours: 2,
        weatherSensitive: false,
        rationale: 'Indoor cultural activity.',
      },
    ];

    const replanned = applyWeatherReplan(items);
    expect(replanned[0].title).toContain('Indoor Alternative');
    expect(replanned[0].type).toBe('indoor');
    expect(replanned[1].title).toBe('Art Gallery Visit');
    expect(replanned[1].type).toBe('culture');
  });
});
