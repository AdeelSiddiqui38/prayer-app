// Ask Imam backend (MVP).
// - Library: scholar-approved answers only. Starts empty.
// - Questions: stored without names. Guests are identified by a random device token.
// - Owner page: /owner (password via OWNER_PASSWORD, HTTP Basic auth).
// - Owner alert: optional push via ntfy.sh (NTFY_TOPIC). Free app: ntfy.

const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8787;
const OWNER_PASSWORD = process.env.OWNER_PASSWORD || '';
const NTFY_TOPIC = process.env.NTFY_TOPIC || '';
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data.json');
const DAILY_LIMIT = 10;
const MIN_LEN = 10;
const MAX_LEN = 1000;
const SCHOOLS = ['hanafi', 'shafii', 'maliki', 'hanbali', 'general'];
const TOPICS = ['prayer', 'fasting', 'zakat', 'family', 'business', 'other'];

// Emergency or safety phrases: never queued as normal questions.
const EMERGENCY_TERMS = [
  'suicide', 'kill myself', 'self harm', 'self-harm', 'hurt myself', 'abuse', 'molest', 'rape',
  'assault', 'bleeding', 'chest pain', 'overdose', 'poison', 'unconscious', 'stroke', 'heart attack',
];
const EMERGENCY_MESSAGE =
  'If this is an emergency or someone is in danger, call your local emergency number now. ' +
  'If you are struggling, please talk to a doctor or a trusted person straight away. ' +
  'This app cannot handle urgent matters.';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'what', 'when', 'how', 'can', 'does', 'is', 'are', 'was', 'were',
  'that', 'this', 'there', 'from', 'about', 'should', 'would', 'could', 'have', 'has', 'not', 'my',
  'your', 'his', 'her', 'their', 'our', 'its', 'you', 'they', 'him', 'them', 'into', 'out', 'any',
]);

function load() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { library: [], questions: [], rate: {} };
  }
}

function save(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function terms(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

function isEmergency(text) {
  const t = String(text || '').toLowerCase();
  return EMERGENCY_TERMS.some((term) => t.includes(term));
}

// Library answers that match the question: at least 2 shared terms (1 if the question is short).
function searchLibrary(text, school) {
  const q = new Set(terms(text));
  const needed = q.size <= 2 ? 1 : 2;
  return load()
    .library.filter((e) => e.approved && (school === 'general' || e.school === school || e.school === 'general'))
    .map((e) => {
      const hay = new Set(terms(`${e.question} ${(e.keywords || []).join(' ')}`));
      let score = 0;
      for (const w of q) if (hay.has(w)) score++;
      return { e, score };
    })
    .filter((x) => x.score >= needed)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ e }) => ({
      id: e.id,
      question: e.question,
      answer: e.answer,
      school: e.school,
      sourceUrl: e.sourceUrl || '',
      approvedAt: e.approvedAt,
      disclaimer: 'General guidance. For personal matters, consult a qualified local imam.',
    }));
}

function publicQuestion(q) {
  return {
    id: q.id,
    status: q.status,
    topic: q.topic,
    school: q.school,
    text: q.text,
    createdAt: q.createdAt,
    answer: q.answer || null,
  };
}

const app = express();
app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: false }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Vetted library search.
app.get('/api/library', (req, res) => {
  const school = SCHOOLS.includes(req.query.school) ? req.query.school : 'general';
  res.json({ results: searchLibrary(req.query.q || '', school) });
});

// Submit a question. Returns an answer if the library has one; otherwise queues it for the owner.
app.post('/api/questions', (req, res) => {
  const { text, topic, school, deviceToken } = req.body || {};
  if (typeof deviceToken !== 'string' || deviceToken.length < 16) {
    return res.status(400).json({ error: 'Missing device token.' });
  }
  if (typeof text !== 'string' || text.trim().length < MIN_LEN || text.length > MAX_LEN) {
    return res.status(400).json({ error: `Question must be ${MIN_LEN}–${MAX_LEN} characters.` });
  }
  const topicValue = TOPICS.includes(topic) ? topic : 'other';
  const schoolValue = SCHOOLS.includes(school) ? school : 'general';

  if (isEmergency(text)) {
    return res.status(200).json({ status: 'emergency', message: EMERGENCY_MESSAGE });
  }

  const data = load();
  const day = new Date().toISOString().slice(0, 10);
  const rateKey = `${crypto.createHash('sha256').update(deviceToken).digest('hex').slice(0, 16)}:${day}`;
  data.rate = data.rate || {};
  const count = data.rate[rateKey] || 0;
  if (count >= DAILY_LIMIT) {
    return res.status(429).json({ error: 'You have reached today\'s question limit. Please try again tomorrow.' });
  }
  data.rate[rateKey] = count + 1;

  const matches = searchLibrary(text, schoolValue);
  if (matches.length > 0) {
    save(data);
    return res.json({ status: 'answered', answers: matches });
  }

  const question = {
    id: crypto.randomUUID(),
    deviceHash: crypto.createHash('sha256').update(deviceToken).digest('hex'),
    text: text.trim(),
    topic: topicValue,
    school: schoolValue,
    status: 'pending',
    createdAt: new Date().toISOString(),
    answer: null,
  };
  data.questions.push(question);
  save(data);
  notifyOwner(question);
  res.status(201).json({ status: 'pending', id: question.id });
});

// Status of one question (only for the device that asked it).
app.get('/api/questions/:id', (req, res) => {
  const q = findOwnQuestion(req.params.id, req.query.deviceToken);
  if (!q) return res.status(404).json({ error: 'Not found.' });
  res.json(publicQuestion(q));
});

// All questions for this device.
app.get('/api/my-questions', (req, res) => {
  const hash = tokenHash(req.query.deviceToken);
  if (!hash) return res.status(400).json({ error: 'Missing device token.' });
  const list = load().questions.filter((q) => q.deviceHash === hash).map(publicQuestion);
  res.json({ questions: list });
});

// Delete one of this device's questions.
app.delete('/api/questions/:id', (req, res) => {
  const data = load();
  const hash = tokenHash(req.query.deviceToken);
  const before = data.questions.length;
  data.questions = data.questions.filter((q) => !(q.id === req.params.id && q.deviceHash === hash));
  if (data.questions.length === before) return res.status(404).json({ error: 'Not found.' });
  save(data);
  res.json({ ok: true });
});

function tokenHash(token) {
  if (typeof token !== 'string' || token.length < 16) return null;
  return crypto.createHash('sha256').update(token).digest('hex');
}

function findOwnQuestion(id, token) {
  const hash = tokenHash(token);
  if (!hash) return null;
  return load().questions.find((q) => q.id === id && q.deviceHash === hash) || null;
}

// ---- Owner side ----

function requireOwner(req, res, next) {
  if (!OWNER_PASSWORD) return res.status(503).send('Owner access is not configured (set OWNER_PASSWORD).');
  const header = req.headers.authorization || '';
  const [scheme, encoded] = header.split(' ');
  if (scheme !== 'Basic' || !encoded) {
    res.set('WWW-Authenticate', 'Basic realm="Ask Imam owner"');
    return res.status(401).send('Login required.');
  }
  const pass = Buffer.from(encoded, 'base64').toString().split(':').slice(1).join(':');
  const a = Buffer.from(pass);
  const b = Buffer.from(OWNER_PASSWORD);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    res.set('WWW-Authenticate', 'Basic realm="Ask Imam owner"');
    return res.status(401).send('Wrong password.');
  }
  next();
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

app.get('/owner', requireOwner, (_req, res) => {
  const data = load();
  const pending = data.questions.filter((q) => q.status === 'pending');
  const answered = data.questions.filter((q) => q.status === 'answered').slice(-20).reverse();
  const card = (q) => `
    <div class="card">
      <div class="meta">${esc(q.createdAt.slice(0, 16).replace('T', ' '))} · ${esc(q.topic)} · ${esc(q.school)} · ${esc(q.id.slice(0, 8))}</div>
      <p>${esc(q.text)}</p>
      <form method="post" action="/owner/questions/${esc(q.id)}/answer">
        <label>Answer (write only what the approved source says)</label>
        <textarea name="answer" rows="4" required>${esc(q.answer || '')}</textarea>
        <label>School this applies to</label>
        <select name="school">${['general', 'hanafi', 'shafii', 'maliki', 'hanbali']
          .map((s) => `<option value="${s}" ${s === q.school ? 'selected' : ''}>${s}</option>`)
          .join('')}</select>
        <label>Source link (book, fatwa council page)</label>
        <input name="sourceUrl" type="url" placeholder="https://" />
        <label>Scholar who approved (optional, leave blank to keep private)</label>
        <input name="approvedBy" />
        <button>Approve and publish</button>
      </form>
    </div>`;
  res.type('html').send(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Ask Imam owner</title>
<style>
body{font-family:system-ui,sans-serif;max-width:720px;margin:auto;padding:16px;color:#1B2A24;background:#fff}
.card{border:1px solid #D9E6DF;border-radius:12px;padding:14px;margin:12px 0}
.meta{color:#6B7F76;font-size:13px}
textarea,input,select{width:100%;box-sizing:border-box;margin:4px 0 10px;padding:8px;font-size:15px}
label{font-size:13px;color:#6B7F76}
button{background:#2E7D5B;color:#fff;border:0;border-radius:10px;padding:12px 16px;font-size:16px}
</style></head><body>
<h2>New questions (${pending.length})</h2>
${pending.length ? pending.map(card).join('') : '<p>No pending questions.</p>'}
<h2>Recently answered</h2>
${answered.map((q) => `<div class="card"><div class="meta">${esc(q.createdAt.slice(0, 10))} · ${esc(q.school)}</div><p><b>Q:</b> ${esc(q.text)}</p><p><b>A:</b> ${esc(q.answer)}</p></div>`).join('') || '<p>None yet.</p>'}
</body></html>`);
});

app.post('/owner/questions/:id/answer', requireOwner, (req, res) => {
  const { answer, school, sourceUrl, approvedBy } = req.body || {};
  if (typeof answer !== 'string' || answer.trim().length < 5) return res.status(400).send('Answer is required.');
  const data = load();
  const q = data.questions.find((x) => x.id === req.params.id);
  if (!q) return res.status(404).send('Question not found.');

  const schoolValue = SCHOOLS.includes(school) ? school : 'general';
  const safeUrl = /^https?:\/\//.test(sourceUrl || '') ? sourceUrl : '';
  data.library.push({
    id: crypto.randomUUID(),
    question: q.text,
    keywords: terms(q.text).slice(0, 12),
    answer: answer.trim(),
    school: schoolValue,
    sourceUrl: safeUrl,
    approvedBy: approvedBy ? String(approvedBy).slice(0, 80) : '',
    approved: true,
    approvedAt: new Date().toISOString().slice(0, 10),
  });
  q.status = 'answered';
  q.answer = {
    text: answer.trim(),
    school: schoolValue,
    sourceUrl: safeUrl,
    approvedAt: new Date().toISOString().slice(0, 10),
    disclaimer: 'General guidance. For personal matters, consult a qualified local imam.',
  };
  save(data);
  res.redirect('/owner');
});

// Optional owner alert: free push to the ntfy app on the owner's phone.
function notifyOwner(q) {
  if (!NTFY_TOPIC || typeof fetch !== 'function') return;
  fetch(`https://ntfy.sh/${encodeURIComponent(NTFY_TOPIC)}`, {
    method: 'POST',
    headers: { Title: 'New Ask Imam question', Tags: 'question' },
    body: `${q.topic} · ${q.school}: ${q.text.slice(0, 120)}`,
  }).catch(() => {});
}

app.listen(PORT, () => {
  console.log(`Ask Imam server on http://localhost:${PORT}`);
});
