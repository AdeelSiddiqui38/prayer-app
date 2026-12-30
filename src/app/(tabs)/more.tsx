import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { loadSettings, saveSettings, School, SCHOOL_LABELS, Settings } from '../../lib/settings';
import { scheduleAzaan } from '../../lib/azaan';
import { colors, spacing } from '../../lib/theme';

const SCHOOLS: School[] = ['hanafi', 'shafii', 'maliki', 'hanbali', 'general'];

export default function More() {
  const [settings, setSettings] = useState<Settings | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadSettings().then(setSettings);
    }, []),
  );

  if (!settings) return null;

  async function chooseSchool(school: School) {
    const updated = await saveSettings({ school });
    setSettings(updated);
    if (updated.azaanEnabled && updated.coords) {
      await scheduleAzaan(updated.coords, school);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.section}>School of thought</Text>
      <View style={styles.card}>
        {SCHOOLS.map((s) => (
          <Pressable key={s} onPress={() => chooseSchool(s)} style={styles.row}>
            <Text style={[styles.rowText, settings.school === s && styles.selected]}>{SCHOOL_LABELS[s]}</Text>
            {settings.school === s ? <Text style={styles.check}>✓</Text> : null}
          </Pressable>
        ))}
      </View>

      <Text style={styles.section}>Setup</Text>
      <View style={styles.card}>
        <Pressable onPress={() => router.replace('/onboarding')} style={styles.row}>
          <Text style={styles.rowText}>Run setup again</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.sm },
  section: { color: colors.muted, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginTop: spacing.md },
  card: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 16, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: spacing.md, minHeight: 48 },
  rowText: { color: colors.text, fontSize: 16 },
  selected: { color: colors.primary, fontWeight: '700' },
  check: { color: colors.primary, fontSize: 18, fontWeight: '700' },
});
