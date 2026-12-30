import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../../lib/theme';

export default function Footprints() {
  return (
    <View style={styles.center}>
      <Text style={styles.title}>Footprints</Text>
      <Text style={styles.muted}>Your private prayer map arrives in Milestone 2.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, gap: spacing.sm, backgroundColor: colors.background },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 16, textAlign: 'center' },
});
