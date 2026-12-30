import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SCHOOL_LABELS, saveSettings, School } from '../lib/settings';
import { getCurrentCoords } from '../lib/location';
import { ensureAzaanChannel, scheduleAzaan } from '../lib/azaan';
import { colors, spacing } from '../lib/theme';

const SCHOOLS: School[] = ['hanafi', 'shafii', 'maliki', 'hanbali', 'general'];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [school, setSchool] = useState<School>('general');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function finish() {
    setBusy(true);
    setMessage(null);
    const coords = await getCurrentCoords();
    if (!coords) {
      setMessage('Location is needed for accurate prayer times. You can allow it in phone settings and try again.');
      setBusy(false);
      return;
    }
    await saveSettings({ onboarded: true, school, coords, azaanEnabled: true });
    if (await ensureAzaanChannel()) {
      await scheduleAzaan(coords, { school, method: 'auto' });
    }
    setBusy(false);
    router.replace('/(tabs)');
  }

  if (step === 0) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.body}>
          Prayer times, azaan and Qibla, set for wherever you are. Your data stays on your phone.
        </Text>
        <Button label="Next" onPress={() => setStep(1)} />
      </View>
    );
  }

  if (step === 1) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>Choose your school of thought</Text>
        <Text style={styles.body}>This sets prayer calculation details. You can change it later in Settings.</Text>
        {SCHOOLS.map((s) => (
          <Pressable
            key={s}
            onPress={() => setSchool(s)}
            style={[styles.option, school === s && styles.optionSelected]}
          >
            <Text style={[styles.optionText, school === s && styles.optionTextSelected]}>
              {SCHOOL_LABELS[s]}
            </Text>
          </Pressable>
        ))}
        <Button label="Next" onPress={() => setStep(2)} />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Location</Text>
      <Text style={styles.body}>
        Your location is used only to calculate prayer times and the Qibla. It is not shared or stored on any server.
      </Text>
      {message ? <Text style={styles.error}>{message}</Text> : null}
      <Button label={busy ? 'Please wait…' : 'Allow location and continue'} onPress={finish} disabled={busy} />
      <Pressable onPress={finish} disabled={busy} style={styles.secondary}>
        <Text style={styles.secondaryText}>Start as guest</Text>
      </Pressable>
    </View>
  );
}

function Button({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.button, disabled && { opacity: 0.6 }]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, justifyContent: 'center', gap: spacing.md },
  title: { fontSize: 26, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, color: colors.muted, lineHeight: 22 },
  option: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: spacing.md, backgroundColor: colors.surface },
  optionSelected: { borderColor: colors.primary, backgroundColor: '#E3F1EA' },
  optionText: { fontSize: 16, color: colors.text },
  optionTextSelected: { color: colors.primary, fontWeight: '600' },
  button: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', minHeight: 48 },
  buttonText: { color: colors.primaryText, fontSize: 16, fontWeight: '600' },
  secondary: { alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  secondaryText: { color: colors.primary, fontSize: 16, fontWeight: '600' },
  error: { color: '#A33A3A', fontSize: 14 },
});
