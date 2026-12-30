import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  deleteQuestion,
  EMERGENCY_MESSAGE,
  IMAM_API_URL,
  LibraryHit,
  LocalQuestion,
  submitQuestion,
  syncQuestions,
  Topic,
  TOPICS,
  TOPIC_LABELS,
} from '../../lib/imam';
import { loadSettings, School, SCHOOL_LABELS } from '../../lib/settings';
import { colors, spacing } from '../../lib/theme';

const MIN_LEN = 10;
const MAX_LEN = 1000;

export default function AskImam() {
  const [school, setSchool] = useState<School>('general');
  const [topic, setTopic] = useState<Topic>('prayer');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [answers, setAnswers] = useState<LibraryHit[]>([]);
  const [questions, setQuestions] = useState<LocalQuestion[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  const refresh = useCallback(() => {
    loadSettings().then((s) => setSchool(s.school));
    syncQuestions().then(setQuestions);
  }, []);
  useFocusEffect(refresh);

  async function ask() {
    setMessage(null);
    setAnswers([]);
    const trimmed = text.trim();
    if (trimmed.length < MIN_LEN) {
      setMessage(`Please write at least ${MIN_LEN} characters.`);
      return;
    }
    setBusy(true);
    try {
      const result = await submitQuestion(trimmed, topic, school);
      if (result.kind === 'emergency') {
        setMessage(result.message);
      } else if (result.kind === 'answered') {
        setAnswers(result.answers);
        setText('');
      } else {
        setMessage('Your question has been sent to a scholar. You will see the answer here when it is ready.');
        setText('');
        setQuestions(await syncQuestions());
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(q: LocalQuestion) {
    Alert.alert('Delete this question?', 'It will be removed from this phone and the server.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteQuestion(q.id);
          setQuestions(await syncQuestions());
        },
      },
    ]);
  }

  const notConnected = !IMAM_API_URL;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {notConnected ? (
        <View style={styles.card}>
          <Text style={styles.body}>Ask Imam is not connected to the service yet.</Text>
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.section}>Ask a question</Text>
        <Text style={styles.small}>Answers follow your school of thought: {SCHOOL_LABELS[school]}. You can change it in More.</Text>

        <View style={styles.wrap}>
          {TOPICS.map((t) => (
            <Chip key={t} label={TOPIC_LABELS[t]} active={topic === t} onPress={() => setTopic(t)} />
          ))}
        </View>

        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Write your question. Do not include your name or personal details."
          placeholderTextColor={colors.muted}
          multiline
          maxLength={MAX_LEN}
          style={styles.input}
          editable={!busy && !notConnected}
        />
        <Text style={styles.small}>{text.length}/{MAX_LEN}</Text>

        <Pressable onPress={ask} disabled={busy || notConnected} style={[styles.button, (busy || notConnected) && { opacity: 0.6 }]}>
          <Text style={styles.buttonText}>{busy ? 'Sending…' : 'Ask'}</Text>
        </Pressable>

        {message ? <Text style={message === EMERGENCY_MESSAGE ? styles.alert : styles.body}>{message}</Text> : null}
      </View>

      {answers.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.section}>Answers from our library</Text>
          {answers.map((a) => (
            <View key={a.id} style={styles.answer}>
              <Text style={styles.body}>{a.answer}</Text>
              <Text style={styles.small}>School: {SCHOOL_LABELS[a.school]} · Approved {a.approvedAt}</Text>
              {a.sourceUrl ? <Text style={styles.small}>Source: {a.sourceUrl}</Text> : null}
              <Text style={styles.small}>{a.disclaimer}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <Text style={styles.section}>My questions</Text>
      {questions.length === 0 ? <Text style={styles.small}>No questions yet.</Text> : null}
      {questions.map((q) => {
        const open = openId === q.id;
        return (
          <Pressable key={q.id} onPress={() => setOpenId(open ? null : q.id)} style={styles.card}>
            <View style={styles.row}>
              <Text style={[styles.body, { flex: 1 }]} numberOfLines={open ? undefined : 2}>{q.text}</Text>
              <Text style={q.status === 'answered' ? styles.answered : styles.pending}>
                {q.status === 'answered' ? 'Answered' : 'Waiting'}
              </Text>
            </View>
            {open && q.answer ? (
              <View style={styles.answer}>
                <Text style={styles.body}>{q.answer.text}</Text>
                <Text style={styles.small}>School: {SCHOOL_LABELS[q.answer.school]} · Approved {q.answer.approvedAt}</Text>
                {q.answer.sourceUrl ? <Text style={styles.small}>Source: {q.answer.sourceUrl}</Text> : null}
                <Text style={styles.small}>{q.answer.disclaimer}</Text>
              </View>
            ) : null}
            {open ? (
              <Pressable onPress={() => confirmDelete(q)} style={styles.deleteBtn}>
                <Text style={styles.deleteText}>Delete question</Text>
              </Pressable>
            ) : null}
          </Pressable>
        );
      })}

      <Text style={styles.small}>
        General guidance only. For personal matters, consult a qualified local imam. Answers appear here when you open this screen.
      </Text>
    </ScrollView>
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
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  card: { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: 16, padding: spacing.md, gap: spacing.sm },
  section: { color: colors.text, fontSize: 17, fontWeight: '700' },
  body: { color: colors.text, fontSize: 16, lineHeight: 22 },
  alert: { color: '#A33A3A', fontSize: 15, lineHeight: 21 },
  small: { color: colors.muted, fontSize: 13 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: colors.border, minHeight: 40, justifyContent: 'center' },
  chipActive: { borderColor: colors.primary, backgroundColor: '#E3F1EA' },
  chipText: { color: colors.text, fontSize: 14 },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  input: { minHeight: 110, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: spacing.sm, fontSize: 16, color: colors.text, textAlignVertical: 'top', backgroundColor: colors.surface },
  button: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', minHeight: 48 },
  buttonText: { color: colors.primaryText, fontSize: 16, fontWeight: '600' },
  answer: { gap: spacing.xs, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  answered: { color: colors.primary, fontWeight: '700', fontSize: 13 },
  pending: { color: colors.muted, fontWeight: '600', fontSize: 13 },
  deleteBtn: { alignSelf: 'flex-start', paddingVertical: 6 },
  deleteText: { color: '#A33A3A', fontSize: 14, fontWeight: '600' },
});
