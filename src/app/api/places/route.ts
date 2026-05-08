import { NextRequest, NextResponse } from 'next/server';
import { getOptionalServerEnv } from '@/lib/env';

type ActivityType = 'outdoor' | 'indoor' | 'food' | 'culture' | 'relaxation';

interface PlacesSearchResponse {
  places?: Array<{
    id?: string;
    displayName?: { text?: string };
    formattedAddress?: string;
    rating?: number;
    types?: string[];
  }>;
}

function mapTypesToActivityType(types: string[] = []): ActivityType {
  const normalized = types.join(' ').toLowerCase();
  if (normalized.includes('restaurant') || normalized.includes('food')) return 'food';
  if (normalized.includes('museum') || normalized.includes('art') || normalized.includes('tourist_attraction')) return 'culture';
  if (normalized.includes('park') || normalized.includes('hiking') || normalized.includes('beach')) return 'outdoor';
  if (normalized.includes('spa') || normalized.includes('yoga')) return 'relaxation';
  return 'indoor';
}

function defaultCostForType(type: ActivityType): number {
  if (type === 'food') return 30;
  if (type === 'culture') return 22;
  if (type === 'outdoor') return 18;
  if (type === 'relaxation') return 28;
  return 20;
}

function defaultDurationForType(type: ActivityType): number {
  if (type === 'food') return 2;
  if (type === 'culture') return 2;
  if (type === 'outdoor') return 3;
  if (type === 'relaxation') return 2;
  return 2;
}

async function searchPlaces(query: string, apiKey: string): Promise<PlacesSearchResponse> {
  const response = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.rating,places.types',
    },
    body: JSON.stringify({
      textQuery: query,
      pageSize: 8,
      languageCode: 'en',
    }),
    cache: 'no-store',
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Places API failed (${response.status}): ${body}`);
  }

  return (await response.json()) as PlacesSearchResponse;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const destination = url.searchParams.get('destination');

  if (!destination) {
    return NextResponse.json({ error: 'destination is required' }, { status: 400 });
  }

  const mapsApiKey = getOptionalServerEnv('GOOGLE_MAPS_API_KEY') ?? getOptionalServerEnv('WEATHER_API_KEY');
  if (!mapsApiKey) {
    return NextResponse.json(
      {
        source: 'fallback',
        message: 'GOOGLE_MAPS_API_KEY is missing; cannot fetch destination-specific places.',
        items: [],
      },
      { status: 200 },
    );
  }

  try {
    const [attractions, food] = await Promise.all([
      searchPlaces(`Top attractions in ${destination}`, mapsApiKey),
      searchPlaces(`Best local food places in ${destination}`, mapsApiKey),
    ]);

    const merged = [...(attractions.places ?? []), ...(food.places ?? [])];
    const deduped = Array.from(new Map(merged.map((place) => [place.id ?? place.displayName?.text ?? '', place])).values())
      .filter((place) => Boolean(place.displayName?.text))
      .slice(0, 12)
      .map((place) => {
        const type = mapTypesToActivityType(place.types);
        return {
          id: place.id ?? place.displayName?.text,
          title: place.displayName?.text,
          address: place.formattedAddress ?? destination,
          rating: place.rating ?? null,
          type,
          estimatedCost: defaultCostForType(type),
          durationHours: defaultDurationForType(type),
          weatherSensitive: type === 'outdoor',
          rationale: `Picked from real places in ${destination} and matched to your travel preferences.`,
        };
      });

    return NextResponse.json({
      source: 'google-places-api',
      destination,
      items: deduped,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown places API error';
    return NextResponse.json(
      {
        source: 'fallback-on-error',
        destination,
        items: [],
        message,
      },
      { status: 200 },
    );
  }
}
