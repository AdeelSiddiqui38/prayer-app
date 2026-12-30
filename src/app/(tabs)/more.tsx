import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearSettings,
  loadSettings,
  METHOD_LABELS,
  MethodChoice,
  saveSettings,
  School,
  SCHOOL_LABELS,
  Settings,
} from '../../lib/settings';
import { cancelAzaan, scheduleAzaan } from '../../lib/azaan';
import { clearEntries } from '../../lib/log';
import { colors, spacing } from '../../lib/theme';

const SCHOOLS: School[] = ['hanafi', 'shafii', 'maliki', 'hanbali', 'general'];
const METHODS: MethodChoice[] = ['auto', 'northAmerica', 'muslimWorldLeague', 'karachi', 'ummAlQura', 'egyptian'];

export default function More() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadSettings().then(setSettings);
    }, []),
  );

  if (!settings) return null;

  // Re-schedule azaan so the new times take effect straight away.
  async function update(patch: Partial<Settings>) {
    const updated = await saveSettings(patch);
    setSettings(updated);
    if (updated.azaanEnabled && updated.coords) {
      await scheduleAzaan(updated.coords, { school: updated.school, method: updated.method });
    }
  }

  function confirmDeleteFootprints() {
    Alert.alert(
      'Delete prayer log and footprints?',
      'This removes every prayer record and map point on this phone. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => { await clearEntries(); } },
      ],
    );
  }

  function confirmDeleteAll() {
    Alert.alert(
      'Delete all app data?',
      'This removes settings, prayer log, footprints and scheduled azaan reminders from this phone. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: async () => {
            await cancelAzaan();
            await clearEntries();
            await clearSettings();
            await AsyncStorage.clear();
            router.replace('/onboarding');
          },
        },
      ],
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.section}>School of thought</Text>
      <View style={styles.card}>
        {SCHOOLS.map((s) => (
          <Choice key={s} label={SCHOOL_LABELS[s]} selected={settings.school === s} onPress={() => update({ school: s })} />
        ))}
      </View>

      <Text style={styles.section}>Calculation method</Text>
      <View style={styles.card}>
        {METHODS.map((m) => (
          <Choice key={m} label={METHOD_LABELS[m]} selected={settings.method === m} onPress={() => update({ method: m })} />
        ))}
      </View>
      <Text style={styles.small}>
        Automatic picks a method from your location. Choose a fixed method if your local mosque uses a different one.
      </Text>

      <Text style={styles.section}>Setup</Text>
      <View style={styles.card}>
        <Pressable onPress={() => router.replace('/onboarding')} style={styles.row}>
          <Text style={styles.rowText}>Run setup again</Text>
        </Pressable>
      </View>

      <Text style={styles.section}>Your data</Text>
      <View style={styles.card}>
        <Pressable onPress={confirmDeleteFootprints} style={styles.row}>
          <Text style={styles.danger}>Delete prayer log and footprints</Text>
        </Pressable>
        <Pressable onPress={confirmDeleteAll} style={styles.row}>
          <Text style={styles.danger}>Delete all app data</Text>
        </Pressable>
      </View>
      <Text style={styles.small}>Everything is stored on this phone only.</Text>
    </ScrollView>
  );
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.row}>
      <Text style={[styles.rowText, selected && styles.selected]}>{label}</Text>
      {selected ? <Text style={styles.check}>✓</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm, paddingBottom: spacing.xl },
  section: { color: colors.muted, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginTop: spacing.md },
  card: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: spacing.md, minHeight: 48 },
  rowText: { color: colors.text, fontSize: 16 },
  selected: { color: colors.primary, fontWeight: '700' },
  check: { color: colors.primary, fontSize: 18, fontWeight: '700' },
  danger: { color: '#A33A3A', fontSize: 16, fontWeight: '600' },
  small: { color: colors.muted, fontSize: 13 },
});
