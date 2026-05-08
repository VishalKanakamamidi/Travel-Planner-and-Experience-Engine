import { ItineraryItem, PlaceCandidate, PlannerInput, PlannerResult } from '@/lib/planner/types';

const baseTemplates: PlaceCandidate[] = [
  {
    id: 'template-city-walk',
    title: 'City Walking Tour',
    type: 'outdoor',
    estimatedCost: 25,
    durationHours: 3,
    weatherSensitive: true,
    rationale: 'Great orientation activity to understand the city layout and highlights.',
  },
  {
    id: 'template-museum',
    title: 'Local Museum Visit',
    type: 'culture',
    estimatedCost: 20,
    durationHours: 2,
    weatherSensitive: false,
    rationale: 'Adds cultural context and works well in most weather conditions.',
  },
  {
    id: 'template-food',
    title: 'Food Discovery Trail',
    type: 'food',
    estimatedCost: 35,
    durationHours: 2,
    weatherSensitive: false,
    rationale: 'Introduces local cuisine aligned with dietary preferences.',
  },
  {
    id: 'template-viewpoint',
    title: 'Scenic Viewpoint Session',
    type: 'outdoor',
    estimatedCost: 15,
    durationHours: 2,
    weatherSensitive: true,
    rationale: 'Delivers a memorable destination experience with minimal cost.',
  },
  {
    id: 'template-wellness',
    title: 'Wellness and Recharge Break',
    type: 'relaxation',
    estimatedCost: 30,
    durationHours: 2,
    weatherSensitive: false,
    rationale: 'Balances energy during multi-day itineraries.',
  },
];

function getTripDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const days = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
  return Math.max(1, days);
}

function paceMultiplier(pace: PlannerInput['pace']): number {
  if (pace === 'relaxed') return 0.8;
  if (pace === 'intense') return 1.25;
  return 1;
}

function scoreTemplate(template: PlaceCandidate, input: PlannerInput): number {
  let score = 50;
  if (input.interests.includes(template.type)) score += 25;
  if (template.type === 'food' && input.constraints.vegetarianOnly) score += 10;
  if (input.constraints.familyFriendly && template.type !== 'outdoor') score += 5;
  if (input.constraints.wheelchairAccess && template.type === 'outdoor') score -= 10;
  if (template.rating && template.rating >= 4.5) score += 8;
  return score;
}

export function generateItinerary(input: PlannerInput, liveCandidates?: PlaceCandidate[]): PlannerResult {
  const days = getTripDays(input.startDate, input.endDate);
  const capPerDay = Math.max(1, input.constraints.maxActivitiesPerDay);
  const candidatePool = liveCandidates && liveCandidates.length > 0 ? liveCandidates : baseTemplates;

  const scored = candidatePool
    .map((template) => ({ template, score: scoreTemplate(template, input) }))
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.template);

  const selected: ItineraryItem[] = [];
  let runningCost = 0;
  let day = 1;
  const usedIds = new Set<string>();

  while (day <= days) {
    for (let index = 0; index < capPerDay; index += 1) {
      const template = scored[(day * capPerDay + index) % scored.length];
      const adjustedCost = Math.round(template.estimatedCost * paceMultiplier(input.pace));

      if (runningCost + adjustedCost > input.budget) {
        continue;
      }

      const uniqueId = `${template.id}-${day}-${index}`;
      if (usedIds.has(uniqueId)) continue;
      usedIds.add(uniqueId);

      const item: ItineraryItem = {
        ...template,
        id: uniqueId,
        day,
        estimatedCost: adjustedCost,
      };

      selected.push(item);
      runningCost += adjustedCost;
    }
    day += 1;
  }

  const sourceLabel = liveCandidates && liveCandidates.length > 0 ? 'real destination places' : 'smart default templates';

  return {
    items: selected,
    totalEstimatedCost: runningCost,
    explanation: `Generated ${selected.length} activities for ${input.destination} across ${days} day(s), using ${sourceLabel} while balancing ${input.pace} pace and constraints within budget.`,
  };
}

export function applyWeatherReplan(items: ItineraryItem[]): ItineraryItem[] {
  return items.map((item) => {
    if (!item.weatherSensitive) return item;
    return {
      ...item,
      title: `${item.title} (Indoor Alternative)`,
      type: 'indoor',
      weatherSensitive: false,
      rationale: `${item.rationale} Replanned due to weather risk for a safer indoor experience.`,
    };
  });
}
