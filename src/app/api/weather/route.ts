import { NextRequest, NextResponse } from 'next/server';
import { getOptionalServerEnv } from '@/lib/env';

interface GeocodeResponse {
  results?: Array<{
    geometry?: {
      location?: {
        lat?: number;
        lng?: number;
      };
    };
    formatted_address?: string;
  }>;
  status?: string;
  error_message?: string;
}

interface WeatherResponse {
  weatherCondition?: {
    description?: { text?: string };
    type?: string;
  };
  temperature?: { degrees?: number; unit?: string };
  feelsLikeTemperature?: { degrees?: number; unit?: string };
  precipitation?: {
    probability?: { percent?: number };
  };
  currentTime?: string;
}

function getWeatherKey(): string | undefined {
  return getOptionalServerEnv('GOOGLE_MAPS_API_KEY') ?? getOptionalServerEnv('WEATHER_API_KEY');
}

async function geocodeDestination(destination: string, key: string) {
  const geocodeUrl = new URL('https://maps.googleapis.com/maps/api/geocode/json');
  geocodeUrl.searchParams.set('address', destination);
  geocodeUrl.searchParams.set('key', key);

  const response = await fetch(geocodeUrl.toString(), {
    method: 'GET',
    next: { revalidate: 900 },
  });

  if (!response.ok) {
    throw new Error(`Geocoding request failed with ${response.status}`);
  }

  const data = (await response.json()) as GeocodeResponse;
  const location = data.results?.[0]?.geometry?.location;

  if (!location?.lat || !location?.lng) {
    throw new Error(data.error_message || `Could not geocode destination. Status: ${data.status ?? 'UNKNOWN'}`);
  }

  return {
    latitude: location.lat,
    longitude: location.lng,
    formattedAddress: data.results?.[0]?.formatted_address ?? destination,
  };
}

async function fetchCurrentConditions(latitude: number, longitude: number, key: string) {
  const weatherUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
  weatherUrl.searchParams.set('key', key);
  weatherUrl.searchParams.set('location.latitude', String(latitude));
  weatherUrl.searchParams.set('location.longitude', String(longitude));
  weatherUrl.searchParams.set('unitsSystem', 'METRIC');

  const response = await fetch(weatherUrl.toString(), {
    method: 'GET',
    next: { revalidate: 900 },
  });

  if (!response.ok) {
    throw new Error(`Weather request failed with ${response.status}`);
  }

  return (await response.json()) as WeatherResponse;
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const destination = url.searchParams.get('destination');

  if (!destination) {
    return NextResponse.json({ error: 'destination is required' }, { status: 400 });
  }

  const weatherApiKey = getWeatherKey();
  if (!weatherApiKey) {
    return NextResponse.json(
      {
        destination,
        alert: true,
        source: 'fallback',
        message: 'GOOGLE_MAPS_API_KEY (or WEATHER_API_KEY) is not configured. Using fallback weather risk simulation.',
      },
      { status: 200 },
    );
  }

  try {
    const location = await geocodeDestination(destination, weatherApiKey);
    const weather = await fetchCurrentConditions(location.latitude, location.longitude, weatherApiKey);

    const precipitationProbability = weather.precipitation?.probability?.percent ?? 0;
    const condition = weather.weatherCondition?.description?.text ?? 'Unknown';
    const conditionType = weather.weatherCondition?.type ?? 'UNKNOWN';
    const temperature = weather.temperature?.degrees ?? null;
    const temperatureUnit = weather.temperature?.unit ?? 'CELSIUS';
    const feelsLike = weather.feelsLikeTemperature?.degrees ?? null;

    const alert = precipitationProbability >= 45 || ['THUNDERSTORM', 'RAIN', 'SNOW'].includes(conditionType);

    return NextResponse.json({
      destination,
      resolvedLocation: location.formattedAddress,
      coordinates: {
        latitude: location.latitude,
        longitude: location.longitude,
      },
      source: 'google-weather-api',
      currentTime: weather.currentTime ?? null,
      condition,
      conditionType,
      temperature,
      temperatureUnit,
      feelsLike,
      precipitationProbability,
      alert,
      replanSuggestion: alert
        ? 'Weather risk detected. Consider switching outdoor plans to indoor alternatives.'
        : 'Weather is suitable for scheduled activities.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown weather integration error';

    return NextResponse.json(
      {
        destination,
        alert: true,
        source: 'fallback-on-error',
        message: `Google Weather integration failed: ${message}`,
      },
      { status: 200 },
    );
  }
}
