import AsyncStorage from '@react-native-async-storage/async-storage';

export type School = 'hanafi' | 'shafii' | 'maliki' | 'hanbali' | 'general';

export type Coords = { lat: number; lng: number };

export type Settings = {
  onboarded: boolean;
  school: School;
  azaanEnabled: boolean;
  coords: Coords | null;
};

const KEY = 'settings.v1';

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  school: 'general',
  azaanEnabled: true,
  coords: null,
};

export async function loadSettings(): Promise<Settings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await loadSettings()), ...patch };
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export const SCHOOL_LABELS: Record<School, string> = {
  hanafi: 'Hanafi',
  shafii: "Shafi'i",
  maliki: 'Maliki',
  hanbali: 'Hanbali',
  general: 'General',
};
