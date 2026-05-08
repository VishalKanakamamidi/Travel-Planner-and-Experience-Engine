export type TravelPace = 'relaxed' | 'balanced' | 'intense';

export type ActivityType = 'outdoor' | 'indoor' | 'food' | 'culture' | 'relaxation';

export interface PlannerInput {
  destination: string;
  startDate: string;
  endDate: string;
  budget: number;
  pace: TravelPace;
  interests: string[];
  constraints: {
    maxActivitiesPerDay: number;
    familyFriendly: boolean;
    wheelchairAccess: boolean;
    vegetarianOnly: boolean;
  };
}

export interface ItineraryItem {
  id: string;
  day: number;
  title: string;
  type: ActivityType;
  estimatedCost: number;
  durationHours: number;
  weatherSensitive: boolean;
  rationale: string;
  address?: string;
  rating?: number | null;
}

export interface PlannerResult {
  items: ItineraryItem[];
  totalEstimatedCost: number;
  explanation: string;
}

export type PlaceCandidate = Omit<ItineraryItem, 'day'>;
