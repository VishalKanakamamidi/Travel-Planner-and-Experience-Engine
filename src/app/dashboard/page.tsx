'use client';

import { useMemo, useState } from 'react';
import styles from './page.module.css';
import { applyWeatherReplan, generateItinerary } from '@/lib/planner/engine';
import { PlaceCandidate, PlannerInput, TravelPace } from '@/lib/planner/types';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import Script from 'next/script';

const defaultInput: PlannerInput = {
  destination: 'Bengaluru',
  startDate: new Date().toISOString().slice(0, 10),
  endDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
  budget: 400,
  pace: 'balanced',
  interests: ['culture', 'food'],
  constraints: {
    maxActivitiesPerDay: 3,
    familyFriendly: true,
    wheelchairAccess: false,
    vegetarianOnly: false,
  },
};

interface PlacesApiResponse {
  items?: PlaceCandidate[];
  source?: string;
  message?: string;
}

interface CalendarSyncEvent {
  summary: string;
  description: string;
  location?: string;
  start: { dateTime: string };
  end: { dateTime: string };
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: { access_token?: string; error?: string }) => void;
          }) => { requestAccessToken: (options?: { prompt?: string }) => void };
        };
      };
    };
  }
}

export default function DashboardPage() {
  const [input, setInput] = useState<PlannerInput>(defaultInput);
  const [weatherRisk, setWeatherRisk] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesMessage, setPlacesMessage] = useState('Click "Refresh Real Places" to load destination-specific places.');
  const [liveCandidates, setLiveCandidates] = useState<PlaceCandidate[]>([]);
  const [calendarMessage, setCalendarMessage] = useState('');
  const [calendarLoading, setCalendarLoading] = useState(false);
  const router = useRouter();
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  const fetchLivePlaces = async () => {
    setPlacesLoading(true);
    setPlacesMessage('Fetching real places from Google Places...');
    try {
      const response = await fetch(`/api/places?destination=${encodeURIComponent(input.destination)}`);
      const data = (await response.json()) as PlacesApiResponse;

      if (data.items && data.items.length > 0) {
        setLiveCandidates(data.items);
        setPlacesMessage(`Loaded ${data.items.length} real places for ${input.destination}.`);
      } else {
        setLiveCandidates([]);
        setPlacesMessage(data.message ?? 'No places found, using default templates.');
      }
    } catch {
      setLiveCandidates([]);
      setPlacesMessage('Could not fetch places right now. Using default templates.');
    } finally {
      setPlacesLoading(false);
    }
  };

  const itinerary = useMemo(() => {
    const generated = generateItinerary(input, liveCandidates);
    return weatherRisk ? { ...generated, items: applyWeatherReplan(generated.items) } : generated;
  }, [input, weatherRisk, liveCandidates]);

  const onPaceChange = (pace: TravelPace) => {
    setInput((prev) => ({ ...prev, pace }));
  };

  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      await signOut(auth);
      router.push('/login');
    } finally {
      setLogoutLoading(false);
    }
  };

  const getCalendarAccessToken = async (): Promise<string> =>
    new Promise((resolve, reject) => {
      if (!googleClientId) {
        reject(new Error('Missing NEXT_PUBLIC_GOOGLE_CLIENT_ID in env.'));
        return;
      }

      if (!window.google?.accounts?.oauth2) {
        reject(new Error('Google Identity script is not loaded yet.'));
        return;
      }

      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: googleClientId,
        scope: 'https://www.googleapis.com/auth/calendar.events',
        callback: (response) => {
          if (response.error || !response.access_token) {
            reject(new Error(response.error || 'Failed to obtain Google access token.'));
            return;
          }
          resolve(response.access_token);
        },
      });

      client.requestAccessToken({ prompt: 'consent' });
    });

  const buildCalendarEvents = (): CalendarSyncEvent[] => {
    const baseDate = new Date(input.startDate);
    return itinerary.items.map((item, index) => {
      const eventDate = new Date(baseDate);
      eventDate.setDate(baseDate.getDate() + item.day - 1);
      eventDate.setHours(9 + (index % 3) * 3, 0, 0, 0);
      const endDate = new Date(eventDate);
      endDate.setHours(eventDate.getHours() + item.durationHours);

      return {
        summary: `TrippyGo: ${item.title}`,
        description: `${item.rationale}\nType: ${item.type}\nEstimated cost: $${item.estimatedCost}`,
        location: item.address,
        start: { dateTime: eventDate.toISOString() },
        end: { dateTime: endDate.toISOString() },
      };
    });
  };

  const handleCalendarSync = async () => {
    setCalendarLoading(true);
    setCalendarMessage('');
    try {
      const accessToken = await getCalendarAccessToken();
      const events = buildCalendarEvents();

      const response = await fetch('/api/calendar/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accessToken, events }),
      });

      const data = (await response.json()) as { synced?: number; error?: string };
      if (!response.ok || data.error) {
        throw new Error(data.error || 'Calendar sync failed.');
      }

      setCalendarMessage(`Synced ${data.synced ?? 0} itinerary events to your Google Calendar.`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Calendar sync failed.';
      setCalendarMessage(message);
    } finally {
      setCalendarLoading(false);
    }
  };

  return (
    <div className={styles.pageWrapper}>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      <div className="container">
        <header className={styles.header}>
          <div>
            <h1>TrippyGo</h1>
            <p>Your smart co-pilot for effortless plans, better moments, and zero travel chaos.</p>
          </div>
          <button type="button" className={styles.logoutBtn} onClick={handleLogout} disabled={logoutLoading}>
            {logoutLoading ? 'Logging out...' : 'Logout'}
          </button>
        </header>

        <section className={`glass-panel ${styles.controls}`} aria-label="Trip preferences">
          <div className={styles.grid}>
            <label>
              Destination
              <input
                className={styles.input}
                value={input.destination}
                onChange={(event) => setInput((prev) => ({ ...prev, destination: event.target.value }))}
              />
            </label>

            <label>
              Start date
              <input
                className={styles.input}
                type="date"
                value={input.startDate}
                onChange={(event) => setInput((prev) => ({ ...prev, startDate: event.target.value }))}
              />
            </label>

            <label>
              End date
              <input
                className={styles.input}
                type="date"
                value={input.endDate}
                onChange={(event) => setInput((prev) => ({ ...prev, endDate: event.target.value }))}
              />
            </label>

            <label>
              Budget (USD)
              <input
                className={styles.input}
                type="number"
                min={50}
                value={input.budget}
                onChange={(event) => setInput((prev) => ({ ...prev, budget: Number(event.target.value) || 0 }))}
              />
            </label>
          </div>

          <div className={styles.row}>
            <span>Pace</span>
            <div className={styles.pills}>
              {(['relaxed', 'balanced', 'intense'] as TravelPace[]).map((pace) => (
                <button
                  key={pace}
                  type="button"
                  className={input.pace === pace ? styles.pillActive : styles.pill}
                  onClick={() => onPaceChange(pace)}
                >
                  {pace}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.row}>
            <span>Constraints</span>
            <div className={styles.checks}>
              <label>
                <input
                  type="checkbox"
                  checked={input.constraints.familyFriendly}
                  onChange={(event) =>
                    setInput((prev) => ({
                      ...prev,
                      constraints: { ...prev.constraints, familyFriendly: event.target.checked },
                    }))
                  }
                />
                Family friendly
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={input.constraints.wheelchairAccess}
                  onChange={(event) =>
                    setInput((prev) => ({
                      ...prev,
                      constraints: { ...prev.constraints, wheelchairAccess: event.target.checked },
                    }))
                  }
                />
                Wheelchair access
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={input.constraints.vegetarianOnly}
                  onChange={(event) =>
                    setInput((prev) => ({
                      ...prev,
                      constraints: { ...prev.constraints, vegetarianOnly: event.target.checked },
                    }))
                  }
                />
                Vegetarian only
              </label>
              <label>
                <input type="checkbox" checked={weatherRisk} onChange={(event) => setWeatherRisk(event.target.checked)} />
                Weather alert mode
              </label>
            </div>
          </div>

          <div className={styles.row}>
            <button type="button" className={styles.refreshBtn} onClick={fetchLivePlaces} disabled={placesLoading}>
              {placesLoading ? 'Refreshing places...' : 'Refresh Real Places'}
            </button>
            <p className={styles.sourceText}>{placesMessage}</p>
          </div>
        </section>

        <section className={`glass-panel ${styles.summary}`} aria-live="polite">
          <h2>Engine output</h2>
          <p>{itinerary.explanation}</p>
          <p>Estimated trip spend: ${itinerary.totalEstimatedCost}</p>
          <div className={styles.calendarRow}>
            <button type="button" className={styles.calendarBtn} onClick={handleCalendarSync} disabled={calendarLoading}>
              {calendarLoading ? 'Syncing to Calendar...' : 'Sync to Google Calendar'}
            </button>
            {calendarMessage ? <p className={styles.sourceText}>{calendarMessage}</p> : null}
          </div>
        </section>

        <section className={styles.itinerarySection}>
          {itinerary.items.map((item) => (
            <article key={item.id} className={`glass-panel ${styles.item}`}>
              <h3>
                Day {item.day}: {item.title}
              </h3>
              <p>Type: {item.type}</p>
              <p>Duration: {item.durationHours}h</p>
              <p>Estimated cost: ${item.estimatedCost}</p>
              {item.rating ? <p>Rating: {item.rating.toFixed(1)} / 5</p> : null}
              {item.address ? <p>Location: {item.address}</p> : null}
              <p>{item.rationale}</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
