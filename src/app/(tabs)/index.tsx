import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { loadSettings, saveSettings, Settings, SCHOOL_LABELS, METHOD_LABELS } from '../../lib/settings';
import {
  currentPrayer,
  nextPrayer,
  PRAYER_LABELS,
  PrayerName,
  PrayerSlot,
  todaysPrayers,
} from '../../lib/prayer';
import { cancelAzaan, scheduleAzaan } from '../../lib/azaan';
import { addEntry, dayKey, loadEntries, PlaceType, PrayerEntry, PrayerStatus, STATUS_LABELS } from '../../lib/log';
import { getCurrentCoords } from '../../lib/location';
import MarkPrayerSheet from '../../components/MarkPrayerSheet';
import { colors, spacing } from '../../lib/theme';

const fmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

// A prayer is "on time" if marked within this many minutes of its start.
const ON_TIME_WINDOW_MIN = 60;

function formatCountdown(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function Home() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [entries, setEntries] = useState<PrayerEntry[]>([]);
  const [now, setNow] = useState(new Date());
  const [sheetOpen, setSheetOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const reload = useCallback(() => {
    loadSettings().then(setSettings);
    loadEntries().then(setEntries);
  }, []);

  useFocusEffect(reload);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  if (!settings?.coords) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Location is not set. Run setup again from More.</Text>
      </View>
    );
  }

  const coords = settings.coords;
  const cfg = { school: settings.school, method: settings.method };
  const next: PrayerSlot = nextPrayer(coords, now, cfg);
  const today = todaysPrayers(coords, now, cfg);
  const due = currentPrayer(coords, now, cfg);
  const todayKey = dayKey(now);
  const dueRecorded = due
    ? entries.find((e) => e.date === todayKey && e.prayer === due.name)
    : undefined;

  // Suggest "on time" if within the window after the prayer started.
  const suggested: PrayerStatus =
    due && now.getTime() - due.time.getTime() <= ON_TIME_WINDOW_MIN * 60000 ? 'on_time' : 'late';

  async function toggleAzaan(value: boolean) {
    const updated = await saveSettings({ azaanEnabled: value });
    setSettings(updated);
    if (value && updated.coords) {
      await scheduleAzaan(updated.coords, { school: updated.school, method: updated.method });
    } else {
      await cancelAzaan();
    }
  }

  async function markPrayed(status: PrayerStatus, placeType: PlaceType) {
    if (!due) return;
    setSaving(true);
    let loc: { lat: number; lng: number } | null = null;
    try {
      loc = await getCurrentCoords();
    } catch {
      loc = null;
    }
    await addEntry({
      date: todayKey,
      prayer: due.name as PrayerName,
      status,
      placeType,
      ...(loc ? { lat: loc.lat, lng: loc.lng, accuracyM: undefined } : {}),
    });
    setEntries(await loadEntries());
    setSaving(false);
    setSheetOpen(false);
    setNotice(loc ? null : 'Saved without location (permission not given).');
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.heroLabel}>Next prayer</Text>
        <Text style={styles.heroName}>{PRAYER_LABELS[next.name]}</Text>
        <Text style={styles.heroTime}>{fmt.format(next.time)}</Text>
        <Text style={styles.heroCountdown}>in {formatCountdown(next.time.getTime() - now.getTime())}</Text>
      </View>

      <View style={styles.card}>
        {due ? (
          dueRecorded ? (
            <View style={styles.row}>
              <Text style={styles.rowName}>{PRAYER_LABELS[due.name]} recorded</Text>
              <Text style={styles.recorded}>✓ {STATUS_LABELS[dueRecorded.status]}</Text>
            </View>
          ) : (
            <Pressable onPress={() => setSheetOpen(true)} style={styles.markButton}>
              <Text style={styles.markText}>Mark {PRAYER_LABELS[due.name]} as prayed</Text>
            </Pressable>
          )
        ) : (
          <Text style={styles.muted}>No prayer due yet today.</Text>
        )}
        {notice ? <Text style={styles.small}>{notice}</Text> : null}
      </View>

      <View style={styles.card}>
        {today.map((p) => {
          const isNext = p.name === next.name && p.time.getTime() === next.time.getTime();
          const recorded = entries.some((e) => e.date === todayKey && e.prayer === p.name);
          return (
            <View key={p.name} style={[styles.row, isNext && styles.rowActive]}>
              <Text style={[styles.rowName, isNext && styles.rowNameActive]}>
                {PRAYER_LABELS[p.name]} {recorded ? '✓' : ''}
              </Text>
              <Text style={[styles.rowTime, isNext && styles.rowNameActive]}>{fmt.format(p.time)}</Text>
            </View>
          );
        })}
      </View>

      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.rowName}>Azaan reminders</Text>
          <Switch
            value={settings.azaanEnabled}
            onValueChange={toggleAzaan}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </View>
        <Text style={styles.small}>
          {SCHOOL_LABELS[settings.school]} · {METHOD_LABELS[settings.method]}
        </Text>
      </View>

      <MarkPrayerSheet
        visible={sheetOpen}
        prayer={due?.name ?? null}
        suggestedStatus={suggested}
        saving={saving}
        onCancel={() => setSheetOpen(false)}
        onSave={markPrayed}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, backgroundColor: colors.background },
  muted: { color: colors.muted, fontSize: 16, textAlign: 'center' },
  hero: { backgroundColor: colors.surface, borderRadius: 16, padding: spacing.xl, alignItems: 'center', gap: spacing.xs },
  heroLabel: { color: colors.muted, fontSize: 14, textTransform: 'uppercase', letterSpacing: 1 },
  heroName: { color: colors.primary, fontSize: 32, fontWeight: '700' },
  heroTime: { color: colors.text, fontSize: 24, fontWeight: '600' },
  heroCountdown: { color: colors.muted, fontSize: 16 },
  card: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: spacing.sm, gap: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: spacing.md, borderRadius: 10, minHeight: 48 },
  rowActive: { backgroundColor: '#E3F1EA' },
  rowName: { color: colors.text, fontSize: 16 },
  rowNameActive: { color: colors.primary, fontWeight: '700' },
  rowTime: { color: colors.text, fontSize: 16, fontVariant: ['tabular-nums'] },
  recorded: { color: colors.primary, fontSize: 16, fontWeight: '600' },
  markButton: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', minHeight: 48, margin: spacing.xs },
  markText: { color: colors.primaryText, fontSize: 16, fontWeight: '600' },
  small: { color: colors.muted, fontSize: 13, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
});
