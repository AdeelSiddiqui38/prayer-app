import * as Notifications from 'expo-notifications';
import type { Coords } from './settings';
import { PRAYER_LABELS, PRAYERS, PrayerConfig, prayerTimesFor } from './prayer';

const CHANNEL_ID = 'azaan';
const DAYS_AHEAD = 7;

export async function ensureAzaanChannel(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return false;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Azaan',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
  });
  return true;
}

// Replaces all scheduled azaan reminders for the next few days.
export async function scheduleAzaan(coords: Coords, cfg: PrayerConfig): Promise<number> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = new Date();
  let count = 0;

  for (let d = 0; d < DAYS_AHEAD; d++) {
    const day = new Date(now);
    day.setDate(now.getDate() + d);
    const times = prayerTimesFor(coords, day, cfg);

    for (const name of PRAYERS) {
      const time = times.timeForPrayer(name) as Date;
      if (time.getTime() <= now.getTime()) continue;

      await Notifications.scheduleNotificationAsync({
        content: { title: `${PRAYER_LABELS[name]} time`, body: 'Time for prayer.' },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: time,
          channelId: CHANNEL_ID,
        },
      });
      count++;
    }
  }
  return count;
}

export async function cancelAzaan(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
