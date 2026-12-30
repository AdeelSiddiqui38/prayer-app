import AsyncStorage from '@react-native-async-storage/async-storage';
import type { School } from './settings';

// Base URL of the Ask Imam backend, e.g. https://imam.example.com (set in .env as EXPO_PUBLIC_IMAM_API_URL).
export const IMAM_API_URL = (process.env.EXPO_PUBLIC_IMAM_API_URL || '').replace(/\/$/, '');

export const TOPICS = ['prayer', 'fasting', 'zakat', 'family', 'business', 'other'] as const;
export type Topic = (typeof TOPICS)[number];

export const TOPIC_LABELS: Record<Topic, string> = {
  prayer: 'Prayer',
  fasting: 'Fasting',
  zakat: 'Zakat',
  family: 'Family',
  business: 'Business',
  other: 'Other',
};

export type Answer = {
  text: string;
  school: School;
  sourceUrl: string;
  approvedAt: string;
  disclaimer: string;
};

export type LibraryHit = {
  id: string;
  question: string;
  answer: string;
  school: School;
  sourceUrl: string;
  approvedAt: string;
  disclaimer: string;
};

// Local copy of the questions this phone has asked. No names are stored.
export type LocalQuestion = {
  id: string;
  text: string;
  topic: Topic;
  school: School;
  status: 'pending' | 'answered';
  createdAt: string;
  answer: Answer | null;
};

const TOKEN_KEY = 'imam.deviceToken';
const LIST_KEY = 'imam.questions.v1';

// Client-side safety check (the server checks again).
const EMERGENCY_TERMS = [
  'suicide', 'kill myself', 'self harm', 'self-harm', 'hurt myself', 'abuse', 'molest', 'rape',
  'assault', 'bleeding', 'chest pain', 'overdose', 'poison', 'unconscious', 'stroke', 'heart attack',
];

export function isEmergencyText(text: string): boolean {
  const t = text.toLowerCase();
  return EMERGENCY_TERMS.some((term) => t.includes(term));
}

export const EMERGENCY_MESSAGE =
  'If this is an emergency or someone is in danger, call your local emergency number now. ' +
  'If you are struggling, please talk to a doctor or a trusted person straight away. ' +
  'This app cannot handle urgent matters.';

// Random ID for this install, used to find this phone's questions. Not tied to a person.
export async function getDeviceToken(): Promise<string> {
  const existing = await AsyncStorage.getItem(TOKEN_KEY);
  if (existing) return existing;
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 40; i++) token += chars[Math.floor(Math.random() * chars.length)];
  await AsyncStorage.setItem(TOKEN_KEY, token);
  return token;
}

export async function loadLocalQuestions(): Promise<LocalQuestion[]> {
  try {
    const raw = await AsyncStorage.getItem(LIST_KEY);
    return raw ? (JSON.parse(raw) as LocalQuestion[]) : [];
  } catch {
    return [];
  }
}

async function saveLocalQuestions(list: LocalQuestion[]): Promise<void> {
  await AsyncStorage.setItem(LIST_KEY, JSON.stringify(list));
}

function requireApi(): string {
  if (!IMAM_API_URL) throw new Error('Ask Imam is not connected yet.');
  return IMAM_API_URL;
}

export type SubmitResult =
  | { kind: 'emergency'; message: string }
  | { kind: 'answered'; answers: LibraryHit[] }
  | { kind: 'pending'; id: string };

export async function submitQuestion(text: string, topic: Topic, school: School): Promise<SubmitResult> {
  if (isEmergencyText(text)) return { kind: 'emergency', message: EMERGENCY_MESSAGE };

  const base = requireApi();
  const deviceToken = await getDeviceToken();
  const res = await fetch(`${base}/api/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, topic, school, deviceToken }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || 'Could not send your question. Please try again.');

  if (body.status === 'emergency') return { kind: 'emergency', message: body.message };

  if (body.status === 'answered') {
    return { kind: 'answered', answers: body.answers as LibraryHit[] };
  }

  const list = await loadLocalQuestions();
  list.unshift({
    id: body.id,
    text,
    topic,
    school,
    status: 'pending',
    createdAt: new Date().toISOString(),
    answer: null,
  });
  await saveLocalQuestions(list);
  return { kind: 'pending', id: body.id };
}

// Pull the latest status of this phone's questions from the server.
export async function syncQuestions(): Promise<LocalQuestion[]> {
  const local = await loadLocalQuestions();
  if (!IMAM_API_URL) return local;
  const deviceToken = await getDeviceToken();
  try {
    const res = await fetch(`${IMAM_API_URL}/api/my-questions?deviceToken=${deviceToken}`);
    if (!res.ok) return local;
    const { questions } = (await res.json()) as {
      questions: { id: string; status: 'pending' | 'answered'; text: string; topic: Topic; school: School; createdAt: string; answer: Answer | null }[];
    };
    const merged: LocalQuestion[] = questions.map((q) => ({
      id: q.id,
      text: q.text,
      topic: q.topic,
      school: q.school,
      status: q.status,
      createdAt: q.createdAt,
      answer: q.answer,
    }));
    await saveLocalQuestions(merged);
    return merged;
  } catch {
    return local; // offline: show what we have
  }
}

export async function deleteQuestion(id: string): Promise<void> {
  const list = await loadLocalQuestions();
  await saveLocalQuestions(list.filter((q) => q.id !== id));
  if (IMAM_API_URL) {
    const deviceToken = await getDeviceToken();
    await fetch(`${IMAM_API_URL}/api/questions/${id}?deviceToken=${deviceToken}`, { method: 'DELETE' }).catch(() => {});
  }
}
