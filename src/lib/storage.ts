import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCity } from '../data/cities';
import type { CheckIn, Profile } from './types';

const PROFILE_KEY = 'heatsafe.profile.v1';
const CHECKINS_KEY = 'heatsafe.checkins.v1';

export const defaultProfile: Profile = {
  name: '',
  ageGroup: 'adult',
  conditions: { asthma: false, heart: false, diabetes: false },
  livesAlone: false,
  outdoorWorker: false,
  hasCooling: true,
  trustedContactName: '',
  trustedContactPhone: '',
  cityId: 'toronto',
  emergencyNumber: '911',
};

export async function loadProfile(): Promise<Profile> {
  const raw = await AsyncStorage.getItem(PROFILE_KEY);
  if (!raw) return defaultProfile;
  try {
    const parsed = JSON.parse(raw) as Partial<Profile> & { city?: string };
    const cityId = parsed.cityId ?? (parsed.city ? 'toronto' : defaultProfile.cityId);
    return {
      ...defaultProfile,
      ...parsed,
      cityId,
      emergencyNumber: parsed.emergencyNumber ?? getCity(cityId).emergencyNumber,
      conditions: { ...defaultProfile.conditions, ...(parsed.conditions ?? {}) },
    };
  } catch {
    return defaultProfile;
  }
}

export async function saveProfile(profile: Profile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export async function loadCheckIns(): Promise<CheckIn[]> {
  const raw = await AsyncStorage.getItem(CHECKINS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CheckIn[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveCheckIns(items: CheckIn[]): Promise<void> {
  await AsyncStorage.setItem(CHECKINS_KEY, JSON.stringify(items.slice(0, 30)));
}

export async function addCheckIn(item: CheckIn): Promise<CheckIn[]> {
  const existing = await loadCheckIns();
  const next = [item, ...existing].slice(0, 30);
  await saveCheckIns(next);
  return next;
}
