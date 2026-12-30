import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
} from 'adhan';
import type { Coords, School } from './settings';

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

// Kaaba, Mecca
const KAABA = { lat: 21.4225, lng: 39.8262 };

// Rough North America box. Used only to pick a default calculation method
// until the user chooses one (open item in MVP_SPEC.md).
function isNorthAmerica({ lat, lng }: Coords): boolean {
  return lat >= 15 && lat <= 72 && lng <= -50 && lng >= -170;
}

function paramsFor(school: School, coords: Coords): CalculationParameters {
  const params = isNorthAmerica(coords)
    ? CalculationMethod.NorthAmerica()
    : CalculationMethod.MuslimWorldLeague();
  // Hanafi uses the later Asr time; the other schools use the earlier one.
  params.madhab = school === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function prayerTimesFor(coords: Coords, date: Date, school: School): PrayerTimes {
  const coordinates = new Coordinates(coords.lat, coords.lng);
  return new PrayerTimes(coordinates, date, paramsFor(school, coords));
}

export type PrayerSlot = { name: PrayerName; time: Date };

export function todaysPrayers(coords: Coords, now: Date, school: School): PrayerSlot[] {
  const times = prayerTimesFor(coords, now, school);
  return PRAYERS.map((name) => ({ name, time: times.timeForPrayer(name) as Date }));
}

// Returns the next prayer after `now`, looking into tomorrow if needed.
export function nextPrayer(coords: Coords, now: Date, school: School): PrayerSlot {
  const today = todaysPrayers(coords, now, school);
  const upcoming = today.find((p) => p.time.getTime() > now.getTime());
  if (upcoming) return upcoming;
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return todaysPrayers(coords, tomorrow, school)[0];
}

// Initial great-circle bearing from the user to the Kaaba, in degrees clockwise from true north.
export function qiblaBearing({ lat, lng }: Coords): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const φ1 = toRad(lat);
  const φ2 = toRad(KAABA.lat);
  const Δλ = toRad(KAABA.lng - lng);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}
