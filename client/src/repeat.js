import { useState } from 'react';
import { usePathname, useRouter } from 'expo-router';
import { findActive, setActive } from './active';
import { api } from './api';
import { groupByExercise, parseRest, rest, today } from './format';
import { drafts, handOff } from './handoff';

// Only finished workouts with sets can be repeated
export const canRepeat = (w) => Boolean(w.finished_at) && w.set_count > 0;

// Last time's sets as rows for the log screen: filled in, but not ticked.
// `was` remembers the copied numbers, and `said` the old comment, which is only shown as a hint.
const copyBlocks = (sets, exercises) => groupByExercise(sets).flatMap((g) => {
  const exercise = exercises.find((e) => e.id === g.id);
  if (!exercise) return [];
  const rows = g.sets.map((set, i) => {
    const was = { kg: String(Number(set.weight_kg)), reps: String(set.reps), rest: set.rest_seconds == null ? '' : rest(set.rest_seconds) };
    return { n: i + 1, id: null, ...was, comment: '', saved: null, busy: false, was, said: set.comment ?? '' };
  });
  return [{ id: g.id, name: exercise.name, last: exercise.last_sets, rows }];
});

// Starts a new workout from an old one and opens it
export function useRepeat(onStarted) {
  const router = useRouter();
  const path = usePathname();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const repeat = async (id) => {
    setBusy(true);
    setError(null);
    try {
      // Everything is loaded first, so a failure doesn't leave an empty workout behind
      const [source, exercises, workouts] = await Promise.all([api(`/workouts/${id}`), api('/exercises'), api('/workouts')]);
      if (findActive(workouts)) throw new Error('Finish or delete the workout in progress first.');
      const blocks = copyBlocks(source.sets, exercises);
      if (!blocks.length) throw new Error('That workout has no sets to repeat.');

      const workout = await api('/workouts', { method: 'POST', body: { name: source.name ?? 'Workout', workout_date: today() } });
      // Kept as a draft, like anything else you haven't ticked yet
      drafts.set(workout.id, { blocks, open: blocks[0].id, note: '', savedNote: workout.note, from: { id: source.id, date: source.workout_date, blocks } });
      handOff(workout, exercises);
      setActive(workout.id);
      onStarted?.();
      (path === '/workout' ? router.replace : router.push)(`/log/${workout.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  return { repeat, busy, error };
}

const kgOf = (text) => Number(text.replace(',', '.'));

// Which of a row's numbers differ from the copied ones. An empty weight or reps box still means the old number.
export const changes = ({ was, kg, reps, rest: time }) => ({
  kg: Boolean(was && kg.trim()) && kgOf(kg) !== kgOf(was.kg),
  reps: Boolean(was && reps.trim()) && Number(reps) !== Number(was.reps),
  rest: Boolean(was) && parseRest(time) !== parseRest(was.rest),
});

// 'was 62.5 kg, 8 reps'
export const wasText = (row) => {
  const diff = changes(row);
  const parts = [diff.kg && `${row.was.kg} kg`, diff.reps && `${row.was.reps} reps`, diff.rest && (row.was.rest ? `${row.was.rest} rest` : 'no rest')].filter(Boolean);
  return parts.length ? `was ${parts.join(', ')}` : '';
};

// After you change a weight: the sets still to do that could use it too
export const sameWeight = (rows) => {
  const i = rows.findLastIndex((r) => changes(r).kg && Number.isFinite(kgOf(r.kg)));
  if (i < 0) return null;
  const left = rows.slice(i + 1).filter((r) => r.id == null && !r.busy && kgOf(r.kg) !== kgOf(rows[i].kg));
  return left.length ? { kg: rows[i].kg.trim(), numbers: left.map((r) => r.n) } : null;
};

// What a finished workout did differently from the one it was copied from, set by set
export const compare = (before, after) => {
  const text = (set) => `${Number(set.weight_kg)} kg × ${set.reps}`;
  const time = (set) => (set.rest_seconds == null ? 'no rest' : rest(set.rest_seconds));
  const old = new Map(groupByExercise(before).map((g) => [g.id, g.sets]));
  const now = groupByExercise(after);
  const found = [];
  const check = (exercise, n, a, b) => {
    const key = `${exercise.id}-${n}`;
    const moved = a && b && a.rest_seconds !== b.rest_seconds;
    if (!a) found.push({ key, name: exercise.name, n, from: 'Added', to: text(b) });
    else if (!b) found.push({ key, name: exercise.name, n, from: text(a), to: 'Skipped' });
    else if (moved || text(a) !== text(b)) {
      found.push({ key, name: exercise.name, n, from: moved ? `${text(a)}, ${time(a)}` : text(a), to: moved ? `${text(b)}, ${time(b)}` : text(b) });
    }
  };
  // Copied sets are numbered 1, 2, 3… whatever gaps the old workout had
  for (const g of now) {
    const sets = old.get(g.id) ?? [];
    const numbers = new Set([...sets.map((_, i) => i + 1), ...g.sets.map((set) => set.set_number)]);
    for (const n of [...numbers].sort((a, b) => a - b)) check(g, n, sets[n - 1], g.sets.find((set) => set.set_number === n));
  }
  for (const g of groupByExercise(before)) if (!now.some((x) => x.id === g.id)) g.sets.forEach((set, i) => check(g, i + 1, set));
  return found;
};
