export type CityPreset = {
  id: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  emergencyNumber: string;
  /** Typical hot-day demo conditions for a quick, location-relevant judge demo. */
  demoFeelsLikeC: number;
  demoHumidity: number;
  demoAqi: number;
  demoUv: number;
};

/** Global city presets so demos work anywhere — never Canada-only. */
export const CITIES: CityPreset[] = [
  { id: 'toronto', name: 'Toronto', country: 'Canada', latitude: 43.6532, longitude: -79.3832, emergencyNumber: '911', demoFeelsLikeC: 41, demoHumidity: 68, demoAqi: 112, demoUv: 8 },
  { id: 'new-york', name: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.006, emergencyNumber: '911', demoFeelsLikeC: 39, demoHumidity: 64, demoAqi: 96, demoUv: 8 },
  { id: 'london', name: 'London', country: 'United Kingdom', latitude: 51.5072, longitude: -0.1276, emergencyNumber: '999', demoFeelsLikeC: 34, demoHumidity: 60, demoAqi: 62, demoUv: 6 },
  { id: 'paris', name: 'Paris', country: 'France', latitude: 48.8566, longitude: 2.3522, emergencyNumber: '112', demoFeelsLikeC: 38, demoHumidity: 55, demoAqi: 74, demoUv: 7 },
  { id: 'sydney', name: 'Sydney', country: 'Australia', latitude: -33.8688, longitude: 151.2093, emergencyNumber: '000', demoFeelsLikeC: 40, demoHumidity: 58, demoAqi: 84, demoUv: 10 },
  { id: 'mumbai', name: 'Mumbai', country: 'India', latitude: 19.076, longitude: 72.8777, emergencyNumber: '112', demoFeelsLikeC: 42, demoHumidity: 82, demoAqi: 148, demoUv: 9 },
  { id: 'singapore', name: 'Singapore', country: 'Singapore', latitude: 1.3521, longitude: 103.8198, emergencyNumber: '995', demoFeelsLikeC: 37, demoHumidity: 85, demoAqi: 88, demoUv: 10 },
  { id: 'nairobi', name: 'Nairobi', country: 'Kenya', latitude: -1.2921, longitude: 36.8219, emergencyNumber: '999', demoFeelsLikeC: 30, demoHumidity: 62, demoAqi: 58, demoUv: 9 },
  { id: 'sao-paulo', name: 'São Paulo', country: 'Brazil', latitude: -23.5505, longitude: -46.6333, emergencyNumber: '193', demoFeelsLikeC: 36, demoHumidity: 70, demoAqi: 92, demoUv: 8 },
  { id: 'tokyo', name: 'Tokyo', country: 'Japan', latitude: 35.6762, longitude: 139.6503, emergencyNumber: '119', demoFeelsLikeC: 38, demoHumidity: 72, demoAqi: 76, demoUv: 8 },
  { id: 'cape-town', name: 'Cape Town', country: 'South Africa', latitude: -33.9249, longitude: 18.4241, emergencyNumber: '10177', demoFeelsLikeC: 34, demoHumidity: 54, demoAqi: 46, demoUv: 9 },
  { id: 'mexico-city', name: 'Mexico City', country: 'Mexico', latitude: 19.4326, longitude: -99.1332, emergencyNumber: '911', demoFeelsLikeC: 31, demoHumidity: 55, demoAqi: 118, demoUv: 8 },
];

export function getCity(id: string): CityPreset {
  return CITIES.find((c) => c.id === id) ?? CITIES[0];
}
