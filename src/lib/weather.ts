import * as Location from 'expo-location';
import { getCity } from '../data/cities';
import type { WeatherSnapshot } from './types';

export type ScenarioKind = 'hot' | 'polluted' | 'mild';

export type Coordinates = {
  latitude: number;
  longitude: number;
  label: string;
  emergencyNumber: string;
  isLive: boolean;
};

export async function resolveCoordinates(cityId: string): Promise<Coordinates> {
  const requestLive = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    return Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Lowest });
  };

  try {
    // Cap the browser/OS permission + GPS wait so web previews never hang in loading.
    const pos = await Promise.race([
      requestLive(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500)),
    ]);
    if (pos) {
      return {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        label: 'Your location',
        emergencyNumber: getCity(cityId).emergencyNumber,
        isLive: true,
      };
    }
  } catch {
    // Location unsupported (web) or denied — fall back to selected city.
  }
  const city = getCity(cityId);
  return {
    latitude: city.latitude,
    longitude: city.longitude,
    label: `${city.name}, ${city.country}`,
    emergencyNumber: city.emergencyNumber,
    isLive: false,
  };
}

/** Clearly identified demo scenarios — never presented as live observations. */
export function demoScenario(kind: ScenarioKind, cityId: string): WeatherSnapshot {
  const city = getCity(cityId);
  const hot = kind === 'hot';
  const polluted = kind === 'polluted';
  return {
    temperatureC: hot ? city.demoFeelsLikeC - 5 : polluted ? 21 : 22,
    humidity: hot ? city.demoHumidity : polluted ? 52 : 45,
    feelsLikeC: hot ? city.demoFeelsLikeC : polluted ? 22 : 22,
    uvIndex: hot ? city.demoUv : polluted ? 3 : 3,
    // Demonstrates that unhealthy air (176 = US AQI "Unhealthy") can occur on a
    // mild day — personal heat risk stays Low while air risk is High.
    aqi: hot ? city.demoAqi : polluted ? 176 : 28,
    condition: hot ? 'Hot & hazy' : polluted ? 'Hazy / poor air' : 'Partly cloudy',
    isDemo: true,
    locationLabel: `${city.name}, ${city.country}`,
    observedAt: null,
    fetchedAt: new Date().toISOString(),
    source: 'Demo',
    locationSource: 'demo-city',
  };
}

function numeric(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Open-Meteo current weather + US AQI: free, no API key, works worldwide. */
export async function fetchLiveWeather(cityId: string): Promise<WeatherSnapshot> {
  const coords = await resolveCoordinates(cityId);
  const locationLabel =
    (coords.isLive ? await reverseGeocodeCity(coords.latitude, coords.longitude) : null) ??
    coords.label;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${coords.latitude}&longitude=${coords.longitude}` +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,uv_index,weather_code';

  const airUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${coords.latitude}&longitude=${coords.longitude}` +
    '&current=us_aqi';

  try {
    const [weatherResponse, airResponse] = await Promise.all([
      fetch(weatherUrl),
      fetch(airUrl),
    ]);
    if (!weatherResponse.ok) throw new Error('Open-Meteo weather unavailable');

    const weather = (await weatherResponse.json()) as {
      current?: {
        time?: string;
        temperature_2m?: number;
        relative_humidity_2m?: number;
        apparent_temperature?: number;
        uv_index?: number;
        weather_code?: number;
      };
    };
    const air = airResponse.ok
      ? ((await airResponse.json()) as {
          current?: { us_aqi?: number };
          current_units?: { us_aqi?: string };
        })
      : null;

    const current = weather.current ?? {};
    const temperatureC = numeric(current.temperature_2m);
    if (temperatureC == null) throw new Error('Open-Meteo returned no temperature');

    // Missing fields stay null. Never substitute 0 or a demo number for live data.
    const aqiRaw = numeric(air?.current?.us_aqi);
    const aqi = air?.current_units?.us_aqi && air.current_units.us_aqi !== 'USAQI' ? null : aqiRaw;

    return {
      temperatureC,
      humidity: numeric(current.relative_humidity_2m),
      feelsLikeC: numeric(current.apparent_temperature) ?? temperatureC,
      uvIndex: numeric(current.uv_index),
      aqi,
      condition: describeWeatherCode(numeric(current.weather_code)),
      isDemo: false,
      locationLabel,
      observedAt: current.time ?? null,
      fetchedAt: new Date().toISOString(),
      source: 'Open-Meteo',
      locationSource: coords.isLive ? 'gps' : 'selected-city',
    };
  } catch {
    // Offline or API error: clearly label demo data. Never claim it is live.
    const demo = demoScenario('hot', cityId);
    return {
      ...demo,
      locationLabel: `${locationLabel} (offline demo — live data unavailable)`,
    };
  }
}

export async function reverseGeocodeCity(
  latitude: number,
  longitude: number
): Promise<string | null> {
  try {
    const url =
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}` +
      `&longitude=${longitude}&localityLanguage=en`;
    const response = await fetch(url);
    if (!response.ok) return null;
    const data = (await response.json()) as { city?: string; countryName?: string };
    return data.city && data.countryName ? `${data.city}, ${data.countryName}` : null;
  } catch {
    return null;
  }
}

function describeWeatherCode(code: number | null): string {
  if (code == null) return 'Conditions unavailable';
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Foggy';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Showers';
  if (code <= 86) return 'Snow showers';
  return 'Thunderstorm';
}

export function formatTemp(c: number | null, unit: 'C' | 'F' = 'C'): string {
  if (c == null) return '—';
  return unit === 'F' ? `${Math.round((c * 9) / 5 + 32)}°F` : `${Math.round(c)}°C`;
}

/** US EPA AQI categories. */
export function describeAqi(aqi: number | null): string {
  if (aqi == null) return 'Unavailable';
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for sensitive groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very unhealthy';
  return 'Hazardous';
}

export function formatTimestamp(iso: string | null): string {
  if (!iso) return 'Unavailable';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Unavailable';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
