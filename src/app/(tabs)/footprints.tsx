import { useCallback, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import FootprintMap from '../../components/FootprintMap';
import {
  addEntry,
  dayKey,
  deleteEntry,
  footprints,
  loadEntries,
  monthSummary,
  PLACE_LABELS,
  PrayerEntry,
  PrayerStatus,
  STATUS_LABELS,
} from '../../lib/log';
import { PRAYERS, PRAYER_LABELS, PrayerName } from '../../lib/prayer';
import { colors, spacing } from '../../lib/theme';

type Tab = 'map' | 'log';

export default function Footprints() {
  const [tab, setTab] = useState<Tab>('map');
  const [entries, setEntries] = useState<PrayerEntry[]>([]);

  const reload = useCallback(() => {
    loadEntries().then(setEntries);
  }, []);
  useFocusEffect(reload);

  const mapped = useMemo(() => footprints(entries), [entries]);

  return (
    <View style={styles.screen}>
      <View style={styles.segment}>
        <SegmentButton label="Map" active={tab === 'map'} onPress={() => setTab('map')} />
        <SegmentButton label="Log" active={tab === 'log'} onPress={() => setTab('log')} />
      </View>

      {tab === 'map' ? (
        <View style={styles.mapArea}>
          {mapped.length === 0 ? (
            <Text style={styles.muted}>
              No footprints yet. Mark a prayer on Home with location allowed and it will appear here.
            </Text>
          ) : null}
          <FootprintMap entries={mapped} />
          <Text style={styles.small}>{mapped.length} footprint(s) · only on this phone</Text>
        </View>
      ) : (
        <LogView entries={entries} onChange={reload} />
      )}
    </View>
  );
}

function SegmentButton({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.segBtn, active && styles.segBtnActive]}>
      <Text style={[styles.segText, active && styles.segTextActive]}>{label}</Text>
    </Pressable>
  );
}

function LogView({ entries, onChange }: { entries: PrayerEntry[]; onChange: () => void }) {
  const now = new Date();
  const summary = useMemo(() => monthSummary(entries, now.getFullYear(), now.getMonth()), [entries]);

  const grouped = useMemo(() => {
    const byDay = new Map<string, PrayerEntry[]>();
    const sorted = [...entries].sort((a, b) => b.createdAt - a.createdAt);
    for (const e of sorted) {
      const list = byDay.get(e.date) ?? [];
      list.push(e);
      byDay.set(e.date, list);
    }
    return [...byDay.entries()];
  }, [entries]);

  function confirmDelete(e: PrayerEntry) {
    Alert.alert('Delete this record?', `${PRAYER_LABELS[e.prayer]} on ${e.date}`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteEntry(e.id);
          onChange();
        },
      },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={styles.logContent}>
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>This month</Text>
        <Text style={styles.summary}>
          {summary.total} prayed · {summary.on_time} on time · {summary.late} late · {summary.qadha} qadha
        </Text>
      </View>

      <AddPastPrayer onAdded={onChange} />

      {grouped.length === 0 ? <Text style={styles.muted}>No prayers recorded yet.</Text> : null}

      {grouped.map(([date, list]) => (
        <View key={date} style={styles.card}>
          <Text style={styles.sectionTitle}>{date}</Text>
          {list.map((e) => (
            <Pressable key={e.id} onLongPress={() => confirmDelete(e)} style={styles.entryRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.entryName}>{PRAYER_LABELS[e.prayer]}</Text>
                <Text style={styles.small}>
                  {STATUS_LABELS[e.status]} · {PLACE_LABELS[e.placeType]}
                  {typeof e.lat === 'number' ? ' · footprint' : ''}
                </Text>
              </View>
              <Pressable onPress={() => confirmDelete(e)} style={styles.deleteBtn}>
                <Text style={styles.deleteText}>Delete</Text>
              </Pressable>
            </Pressable>
          ))}
        </View>
      ))}
      <Text style={styles.small}>Press and hold a row, or tap Delete, to remove a record.</Text>
    </ScrollView>
  );
}

// Record a prayer that was missed earlier (qadha), with no location.
function AddPastPrayer({ onAdded }: { onAdded: () => void }) {
  const [prayer, setPrayer] = useState<PrayerName>('fajr');
  const [daysAgo, setDaysAgo] = useState(1);
  const [saved, setSaved] = useState(false);

  async function save() {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const status: PrayerStatus = 'qadha';
    await addEntry({ date: dayKey(d), prayer, status, placeType: 'other' });
    setSaved(true);
    onAdded();
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Add a missed prayer (qadha)</Text>
      <View style={styles.wrap}>
        {PRAYERS.map((p) => (
          <Chip key={p} label={PRAYER_LABELS[p]} active={prayer === p} onPress={() => setPrayer(p)} />
        ))}
      </View>
      <View style={styles.wrap}>
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <Chip key={n} label={n === 1 ? 'Yesterday' : `${n} days ago`} active={daysAgo === n} onPress={() => setDaysAgo(n)} />
        ))}
      </View>
      <Pressable onPress={save} style={styles.saveBtn}>
        <Text style={styles.saveText}>{saved ? 'Saved' : 'Save qadha'}</Text>
      </Pressable>
    </View>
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
  screen: { flex: 1, backgroundColor: colors.background, padding: spacing.md, gap: spacing.sm },
  segment: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 12, padding: 4 },
  segBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 10, minHeight: 44, justifyContent: 'center' },
  segBtnActive: { backgroundColor: colors.background },
  segText: { color: colors.muted, fontSize: 15, fontWeight: '600' },
  segTextActive: { color: colors.primary },
  mapArea: { flex: 1, gap: spacing.xs },
  muted: { color: colors.muted, fontSize: 15, textAlign: 'center', padding: spacing.sm },
  small: { color: colors.muted, fontSize: 13 },
  logContent: { gap: spacing.sm, paddingBottom: spacing.xl },
  card: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: spacing.md, gap: spacing.xs },
  sectionTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  summary: { color: colors.muted, fontSize: 15 },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 8, minHeight: 48 },
  entryName: { color: colors.text, fontSize: 16 },
  deleteBtn: { paddingHorizontal: 12, paddingVertical: 8, minHeight: 40, justifyContent: 'center' },
  deleteText: { color: '#A33A3A', fontSize: 14, fontWeight: '600' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: colors.border, minHeight: 40, justifyContent: 'center' },
  chipActive: { borderColor: colors.primary, backgroundColor: '#E3F1EA' },
  chipText: { color: colors.text, fontSize: 14 },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  saveBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 12, alignItems: 'center', minHeight: 44, marginTop: spacing.xs },
  saveText: { color: colors.primaryText, fontSize: 15, fontWeight: '600' },
});
