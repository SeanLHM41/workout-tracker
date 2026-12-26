const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

// 'YYYY-MM-DD' -> local Date (new Date(text) would read it as UTC)
export const toDate = (text) => {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d);
};

// Today where the user is, as 'YYYY-MM-DD'
const isoDate = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
export const today = () => isoDate(new Date());

// Monday to Sunday of this week, as 'YYYY-MM-DD'
export const thisWeek = () => {
  const now = new Date();
  const monday = now.getDate() - ((now.getDay() + 6) % 7);
  return DAYS.map((_, i) => isoDate(new Date(now.getFullYear(), now.getMonth(), monday + i)));
};

// The same weekday last week, as 'YYYY-MM-DD'
export const lastWeek = () => {
  const now = new Date();
  return isoDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7));
};

export const weekday = (text) => DAYS[toDate(text).getDay()]; // Tuesday
export const longDate = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const dayName = (text) => DAYS[toDate(text).getDay()].slice(0, 3);
export const shortDate = (text) => {
  const d = toDate(text);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
};
export const dayDate = (text) => `${dayName(text)} ${shortDate(text)}`; // Thu 26 Nov
export const monthYear = (text) => {
  const d = toDate(text);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const clock = (iso) => {
  const d = new Date(iso);
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};

export const duration = (w) =>
  w.finished_at ? `${Math.max(1, Math.round((new Date(w.finished_at) - new Date(w.started_at)) / 60000))} min` : null;

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const join = (...parts) => parts.filter(Boolean).join(' · ');

export const rest = (seconds) =>
  seconds == null ? '—' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

// Adds the colon while you type: '145' -> '1:45', '1000' -> '10:00'
export const typeRest = (text) => {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, -2)}:${digits.slice(-2)}` : digits;
};

// '2' -> 2 minutes, '90' -> 90 seconds, '1:30' -> 90 seconds. Blank -> null. Anything else -> NaN.
export const parseRest = (text) => {
  const t = text.trim();
  if (!t) return null;
  if (/^\d$/.test(t)) return Number(t) * 60;
  const m = t.match(/^(?:(\d+):)?(\d+)$/);
  return m ? Number(m[1] ?? 0) * 60 + Number(m[2]) : NaN;
};

// Groups neighbouring sets at the same weight: '60 kg × 8, 8, 7'
export const setsText = (sets, unit = ' kg') => {
  const groups = [];
  for (const s of sets) {
    const kg = Number(s.weight_kg);
    const last = groups.at(-1);
    if (last?.kg === kg) last.reps.push(s.reps);
    else groups.push({ kg, reps: [s.reps] });
  }
  return groups.map((g) => `${g.kg}${unit} × ${g.reps.join(', ')}`).join(' · ');
};

export const topSet = (sets) =>
  sets.reduce((best, s) => {
    const diff = Number(s.weight_kg) - Number(best.weight_kg);
    return diff > 0 || (diff === 0 && s.reps > best.reps) ? s : best;
  });

export const groupByExercise = (sets) => {
  const groups = new Map();
  for (const s of sets) {
    if (!groups.has(s.exercise_id)) groups.set(s.exercise_id, { id: s.exercise_id, name: s.exercise_name, sets: [] });
    groups.get(s.exercise_id).sets.push(s);
  }
  return [...groups.values()];
};
