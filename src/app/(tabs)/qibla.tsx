import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { loadSettings } from '../../lib/settings';
import { qiblaBearing } from '../../lib/prayer';
import { colors, spacing } from '../../lib/theme';

export default function Qibla() {
  const [bearing, setBearing] = useState<number | null>(null);
  const [heading, setHeading] = useState<number | null>(null);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;

    (async () => {
      const settings = await loadSettings();
      if (!settings.coords) return;
      if (!cancelled) setBearing(qiblaBearing(settings.coords));

      sub = await Location.watchHeadingAsync((h) => {
        // trueHeading is -1 when unavailable; fall back to magnetic heading.
        const value = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        setHeading(value);
      });
    })();

    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  if (bearing === null) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Location is not set yet.</Text>
      </View>
    );
  }

  // Needle points to Qibla relative to the top of the phone.
  const rotation = heading === null ? bearing : bearing - heading;
  const aligned = heading !== null && Math.abs(((rotation + 540) % 360) - 180) < 5;

  return (
    <View style={styles.center}>
      <View style={[styles.dial, aligned && styles.dialAligned]}>
        <View style={[styles.needleWrap, { transform: [{ rotate: `${rotation}deg` }] }]}>
          <View style={styles.needle} />
        </View>
        <Text style={styles.kaaba}>🕋</Text>
      </View>
      <Text style={styles.degrees}>{Math.round(bearing)}° from north</Text>
      <Text style={styles.muted}>
        {heading === null
          ? 'Waiting for compass…'
          : aligned
            ? 'You are facing the Qibla'
            : 'Turn your phone until the needle points up'}
      </Text>
      <Text style={styles.small}>Hold the phone flat and away from metal for best accuracy.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.md, backgroundColor: colors.background },
  dial: { width: 240, height: 240, borderRadius: 120, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  dialAligned: { borderColor: colors.primary, borderWidth: 3 },
  needleWrap: { position: 'absolute', width: 240, height: 240, alignItems: 'center', justifyContent: 'flex-start' },
  needle: { width: 8, height: 110, marginTop: 10, borderRadius: 4, backgroundColor: colors.primary },
  kaaba: { fontSize: 36 },
  degrees: { fontSize: 22, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 16, textAlign: 'center' },
  small: { color: colors.muted, fontSize: 13, textAlign: 'center' },
});
