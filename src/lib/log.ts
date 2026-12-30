import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PrayerName } from './prayer';

// Each entry is one prayer. If the user shared their location, the entry is also a footprint.
export type PrayerStatus = 'on_time' | 'late' | 'qadha';
export type PlaceType = 'masjid' | 'home' | 'work' | 'travel' | 'other';

export type PrayerEntry = {
  id: string;
  date: string; // local calendar day, YYYY-MM-DD
  prayer: PrayerName;
  status: PrayerStatus;
  placeType: PlaceType;
  createdAt: number; // epoch ms
  lat?: number;
  lng?: number;
  accuracyM?: number;
  note?: string;
};

const KEY = 'prayerlog.v1';

export const STATUS_LABELS: Record<PrayerStatus, string> = {
  on_time: 'On time',
  late: 'Late',
  qadha: 'Qadha',
};

export const PLACE_LABELS: Record<PlaceType, string> = {
  masjid: 'Masjid',
  home: 'Home',
  work: 'Work',
  travel: 'Travelling',
  other: 'Other',
};

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function loadEntries(): Promise<PrayerEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PrayerEntry[]) : [];
  } catch {
    return [];
  }
}

async function saveEntries(entries: PrayerEntry[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(entries));
}

export async function addEntry(entry: Omit<PrayerEntry, 'id' | 'createdAt'>): Promise<PrayerEntry> {
  const full: PrayerEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: Date.now(),
  };
  const entries = await loadEntries();
  entries.push(full);
  await saveEntries(entries);
  return full;
}

export async function deleteEntry(id: string): Promise<void> {
  const entries = await loadEntries();
  await saveEntries(entries.filter((e) => e.id !== id));
}

export async function deleteEntriesForDay(date: string): Promise<void> {
  const entries = await loadEntries();
  await saveEntries(entries.filter((e) => e.date !== date));
}

export async function clearEntries(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

// Footprints are entries that have a location.
export function footprints(entries: PrayerEntry[]): PrayerEntry[] {
  return entries.filter((e) => typeof e.lat === 'number' && typeof e.lng === 'number');
}

export type MonthSummary = Record<PrayerStatus, number> & { total: number };

export function monthSummary(entries: PrayerEntry[], year: number, month: number): MonthSummary {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const summary: MonthSummary = { on_time: 0, late: 0, qadha: 0, total: 0 };
  for (const e of entries) {
    if (!e.date.startsWith(prefix)) continue;
    summary[e.status]++;
    summary.total++;
  }
  return summary;
}
