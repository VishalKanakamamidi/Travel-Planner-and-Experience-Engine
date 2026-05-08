import { describe, expect, it } from 'vitest';
import { applyWeatherReplan, generateItinerary } from '@/lib/planner/engine';
import { PlannerInput } from '@/lib/planner/types';

const input: PlannerInput = {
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

describe('planner engine', () => {
  it('generates itinerary items within budget', () => {
    const result = generateItinerary(input);
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.totalEstimatedCost).toBeLessThanOrEqual(input.budget);
  });

  it('applies weather replan for weather-sensitive activities', () => {
    const result = generateItinerary(input);
    const replanned = applyWeatherReplan(result.items);

    const hasIndoorAlt = replanned.some((item) => item.title.includes('Indoor Alternative'));
    expect(hasIndoorAlt).toBe(true);
  });
});
