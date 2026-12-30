import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { loadSettings, saveSettings, Settings, SCHOOL_LABELS } from '../../lib/settings';
import { nextPrayer, PRAYER_LABELS, PrayerSlot, todaysPrayers } from '../../lib/prayer';
import { cancelAzaan, scheduleAzaan } from '../../lib/azaan';
import { colors, spacing } from '../../lib/theme';

const fmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

function formatCountdown(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function Home() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [now, setNow] = useState(new Date());

  const reload = useCallback(() => {
    loadSettings().then(setSettings);
  }, []);

  useFocusEffect(reload);

  // Refresh the countdown every 30 seconds.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  if (!settings?.coords) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Location is not set. Restart onboarding from More.</Text>
      </View>
    );
  }

  const coords = settings.coords;
  const next: PrayerSlot = nextPrayer(coords, now, settings.school);
  const today = todaysPrayers(coords, now, settings.school);

  async function toggleAzaan(value: boolean) {
    const updated = await saveSettings({ azaanEnabled: value });
    setSettings(updated);
    if (value && updated.coords) {
      await scheduleAzaan(updated.coords, updated.school);
    } else {
      await cancelAzaan();
    }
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
        {today.map((p) => {
          const isNext = p.name === next.name && p.time.getTime() === next.time.getTime();
          return (
            <View key={p.name} style={[styles.row, isNext && styles.rowActive]}>
              <Text style={[styles.rowName, isNext && styles.rowNameActive]}>{PRAYER_LABELS[p.name]}</Text>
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
        <Text style={styles.small}>School: {SCHOOL_LABELS[settings.school]}</Text>
      </View>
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
  small: { color: colors.muted, fontSize: 13, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
});
