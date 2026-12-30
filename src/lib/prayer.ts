import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  Madhab,
  PrayerTimes,
} from 'adhan';
import type { Coords, MethodChoice, School } from './settings';

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export const PRAYERS: PrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const PRAYER_LABELS: Record<PrayerName, string> = {
  fajr: 'Fajr',
  dhuhr: 'Dhuhr',
  asr: 'Asr',
  maghrib: 'Maghrib',
  isha: 'Isha',
};

export type PrayerConfig = { school: School; method: MethodChoice };

// Kaaba, Mecca
const KAABA = { lat: 21.4225, lng: 39.8262 };

// Rough North America box, used only when the method is 'auto'.
function isNorthAmerica({ lat, lng }: Coords): boolean {
  return lat >= 15 && lat <= 72 && lng <= -50 && lng >= -170;
}

function methodParams(method: MethodChoice, coords: Coords): CalculationParameters {
  const choice =
    method === 'auto' ? (isNorthAmerica(coords) ? 'northAmerica' : 'muslimWorldLeague') : method;
  switch (choice) {
    case 'northAmerica':
      return CalculationMethod.NorthAmerica();
    case 'karachi':
      return CalculationMethod.Karachi();
    case 'ummAlQura':
      return CalculationMethod.UmmAlQura();
    case 'egyptian':
      return CalculationMethod.Egyptian();
    default:
      return CalculationMethod.MuslimWorldLeague();
  }
}

function paramsFor(cfg: PrayerConfig, coords: Coords): CalculationParameters {
  const params = methodParams(cfg.method, coords);
  // Hanafi uses the later Asr time; the other schools use the earlier one.
  params.madhab = cfg.school === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function prayerTimesFor(coords: Coords, date: Date, cfg: PrayerConfig): PrayerTimes {
  return new PrayerTimes(new Coordinates(coords.lat, coords.lng), date, paramsFor(cfg, coords));
}

export type PrayerSlot = { name: PrayerName; time: Date };

export function todaysPrayers(coords: Coords, now: Date, cfg: PrayerConfig): PrayerSlot[] {
  const times = prayerTimesFor(coords, now, cfg);
  return PRAYERS.map((name) => ({ name, time: times.timeForPrayer(name) as Date }));
}

// Next prayer after `now`, looking into tomorrow if needed.
export function nextPrayer(coords: Coords, now: Date, cfg: PrayerConfig): PrayerSlot {
  const today = todaysPrayers(coords, now, cfg);
  const upcoming = today.find((p) => p.time.getTime() > now.getTime());
  if (upcoming) return upcoming;
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return todaysPrayers(coords, tomorrow, cfg)[0];
}

// Most recent prayer whose time has started (today only), or null before Fajr.
export function currentPrayer(coords: Coords, now: Date, cfg: PrayerConfig): PrayerSlot | null {
  const today = todaysPrayers(coords, now, cfg);
  let current: PrayerSlot | null = null;
  for (const p of today) {
    if (p.time.getTime() <= now.getTime()) current = p;
  }
  return current;
}

// Initial great-circle bearing from the user to the Kaaba, degrees clockwise from true north.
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
