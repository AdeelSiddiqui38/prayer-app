import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { PLACE_LABELS, PlaceType, PrayerStatus, STATUS_LABELS } from '../lib/log';
import { PRAYER_LABELS, PrayerName } from '../lib/prayer';
import { colors, spacing } from '../lib/theme';

const PLACES: PlaceType[] = ['masjid', 'home', 'work', 'travel', 'other'];
const STATUSES: PrayerStatus[] = ['on_time', 'late'];

type Props = {
  visible: boolean;
  prayer: PrayerName | null;
  suggestedStatus: PrayerStatus;
  onCancel: () => void;
  onSave: (status: PrayerStatus, placeType: PlaceType) => void;
  saving: boolean;
};

// Bottom sheet to record one prayer: status and where it was prayed.
export default function MarkPrayerSheet({ visible, prayer, suggestedStatus, onCancel, onSave, saving }: Props) {
  const [status, setStatus] = useState<PrayerStatus>(suggestedStatus);
  const [place, setPlace] = useState<PlaceType>('home');

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel} />
      <View style={styles.sheet}>
        <Text style={styles.title}>Mark {prayer ? PRAYER_LABELS[prayer] : ''} as prayed</Text>

        <Text style={styles.label}>Status</Text>
        <View style={styles.row}>
          {STATUSES.map((s) => (
            <Chip key={s} label={STATUS_LABELS[s]} active={status === s} onPress={() => setStatus(s)} />
          ))}
        </View>

        <Text style={styles.label}>Where</Text>
        <View style={styles.wrap}>
          {PLACES.map((p) => (
            <Chip key={p} label={PLACE_LABELS[p]} active={place === p} onPress={() => setPlace(p)} />
          ))}
        </View>

        <Text style={styles.small}>Your location is saved only if you allow it. It stays on this phone.</Text>

        <Pressable
          onPress={() => onSave(status, place)}
          disabled={saving}
          style={[styles.save, saving && { opacity: 0.6 }]}
        >
          <Text style={styles.saveText}>{saving ? 'Saving…' : 'Save'}</Text>
        </Pressable>
        <Pressable onPress={onCancel} style={styles.cancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: colors.background, padding: spacing.lg, gap: spacing.sm, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  label: { color: colors.muted, fontSize: 13, textTransform: 'uppercase', letterSpacing: 1, marginTop: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.border, minHeight: 44, justifyContent: 'center' },
  chipActive: { borderColor: colors.primary, backgroundColor: '#E3F1EA' },
  chipText: { color: colors.text, fontSize: 15 },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  small: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  save: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', minHeight: 48, marginTop: spacing.sm },
  saveText: { color: colors.primaryText, fontSize: 16, fontWeight: '600' },
  cancel: { alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  cancelText: { color: colors.muted, fontSize: 16 },
});
