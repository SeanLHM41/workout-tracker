import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/api';
import ExercisePicker from '../../src/ExercisePicker';
import { dayDate, groupByExercise, parseRest, plural, rest, setsText, topSet, typeRest } from '../../src/format';
import { c } from '../../src/theme';
import { Button, Card, confirm, ErrorText, Icon, Input, Page, s, Status, T, useWide } from '../../src/ui';

// A row is one set. It has an id once it's ticked, which means it's saved in the database.
const blankRow = (n) => ({ n, id: null, kg: '', reps: '', rest: '', comment: '', saved: null, busy: false });

const savedRow = (set) => {
  const row = {
    ...blankRow(set.set_number),
    id: set.id,
    kg: String(Number(set.weight_kg)),
    reps: String(set.reps),
    rest: set.rest_seconds == null ? '' : rest(set.rest_seconds),
    comment: set.comment ?? '',
  };
  return { ...row, saved: JSON.stringify(payload(row)) };
};

const makeBlock = (exercise, sets = []) => {
  const rows = sets.map(savedRow);
  const target = exercise.last_sets.length || 3;
  for (let n = 1; n <= target; n++) if (!rows.some((r) => r.n === n)) rows.push(blankRow(n));
  return { id: exercise.id, name: exercise.name, last: exercise.last_sets, rows: rows.sort((a, b) => a.n - b.n) };
};

// The grey suggestion in an empty box: your previous set's weight, and last time's reps
const hintFor = (block, i) => {
  if (i < 0) return { kg: '', reps: '' };
  const before = hintFor(block, i - 1);
  const prev = block.rows[i - 1];
  const last = block.last[i] ?? block.last.at(-1);
  return {
    kg: prev?.kg || String(last?.weight_kg ?? before.kg),
    reps: String(last?.reps ?? (prev?.reps || before.reps)),
  };
};

// What the API expects. Throws a readable message if a box doesn't make sense.
function payload(row, hint = { kg: '', reps: '' }) {
  const kg = row.kg.trim() || hint.kg;
  const reps = row.reps.trim() || hint.reps;
  const restSeconds = parseRest(row.rest);
  if (kg === '' || !Number.isFinite(Number(kg.replace(',', '.')))) throw new Error(`Set ${row.n}: enter a weight in kg`);
  if (!/^\d+$/.test(reps) || Number(reps) < 1) throw new Error(`Set ${row.n}: enter the number of reps`);
  if (Number.isNaN(restSeconds)) throw new Error(`Set ${row.n}: write rest like 1:30`);
  return { weightKg: Number(kg.replace(',', '.')), reps: Number(reps), restSeconds, comment: row.comment };
}

function SetRow({ row, hint, wide, onChange, onBlur, onTick }) {
  // Leaving the rest box tidies it: '90' becomes '1:30'
  const leaveRest = () => {
    if (row.rest) onChange({ rest: rest(parseRest(row.rest)) });
    onBlur();
  };
  const box = (key, label, placeholder, flex) => (
    <Input value={row[key]} editable={!row.busy} placeholder={placeholder} aria-label={`Set ${row.n} ${label}`}
      inputMode={key === 'kg' ? 'decimal' : 'numeric'}
      onChangeText={(text) => onChange({ [key]: key === 'rest' ? typeRest(text) : text })} onBlur={key === 'rest' ? leaveRest : onBlur}
      style={[{ height: 40, borderRadius: 10, paddingHorizontal: 4, textAlign: 'center', fontFamily: 'Inter_600SemiBold' }, flex]} />
  );
  const comment = (
    <Input value={row.comment} editable={!row.busy} placeholder="Add a comment" aria-label={`Set ${row.n} comment`} maxLength={200}
      onChangeText={(text) => onChange({ comment: text })} onBlur={onBlur}
      style={[{ height: wide ? 40 : 36, borderRadius: 10, paddingHorizontal: 12, backgroundColor: 'transparent', fontSize: 14 }, wide ? { flex: 1 } : { marginLeft: 32 }]} />
  );
  const done = row.id != null;
  const size = (w) => (wide ? { width: w } : { flex: 1 });
  return (
    <View style={{ gap: 6 }}>
      <View style={[s.row, { gap: wide ? 10 : 8 }]}>
        <T w={600} style={{ width: wide ? 30 : 24 }}>{row.n}</T>
        {box('kg', 'weight in kg', hint.kg, size(84))}
        {box('reps', 'reps', hint.reps, size(72))}
        {box('rest', 'rest time', 'm:ss', size(80))}
        {wide && comment}
        <Pressable role="checkbox" aria-checked={done} aria-label={`Set ${row.n} done`} disabled={row.busy} onPress={onTick}
          style={{ width: 44, height: 40, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', opacity: row.busy ? 0.5 : 1,
            borderColor: done ? c.lime : c.border, backgroundColor: done ? c.lime : c.raised }}>
          <Icon name="check" color={done ? c.onLime : c.faint} stroke={2.6} />
        </Pressable>
      </View>
      {!wide && comment}
    </View>
  );
}

const Head = ({ wide }) => (
  <View style={[s.row, { gap: wide ? 10 : 8 }]}>
    {[['SET', wide ? 30 : 24], ['KG', wide && 84], ['REPS', wide && 72], ['REST', wide && 80], [wide ? 'COMMENT' : null], ['', 44]].map(([label, w], i) =>
      label === null ? null : (
        <T key={i} size={12} w={600} color={c.muted}
          style={[w ? { width: w } : { flex: 1 }, i > 0 && i < 4 && { textAlign: 'center' }]}>{label}</T>
      ))}
  </View>
);

export default function Log() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const wide = useWide();
  const [workout, setWorkout] = useState(null);
  const [exercises, setExercises] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState(null);
  const [picking, setPicking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    let current = true;
    Promise.all([api(`/workouts/${id}`), api(`/exercises?excludeWorkout=${id}`)]).then(([w, all]) => {
      if (!current) return;
      const loaded = groupByExercise(w.sets).map((g) => makeBlock(all.find((e) => e.id === g.id), g.sets));
      setWorkout(w);
      setExercises(all);
      setBlocks(loaded);
      setOpen(loaded.at(-1)?.id ?? null);
      setNote(w.note ?? '');
      setError(null);
    }).catch((err) => current && setError(err.message));
    return () => { current = false; };
  }, [id, attempt]);

  if (!workout) return <Page><Status error={error} onRetry={() => { setError(null); setAttempt((n) => n + 1); }} /></Page>;

  const patchRow = (blockId, n, changes) =>
    setBlocks((all) => all.map((b) => b.id !== blockId ? b
      : { ...b, rows: b.rows.map((r) => (r.n === n ? { ...r, ...changes } : r)) }));

  // Saves run one at a time, in order
  const enqueue = (job) => {
    const run = queue.current.then(job);
    queue.current = run.catch(() => {});
    return run;
  };

  const saveEdit = async (block, row) => {
    const body = payload(row);
    if (JSON.stringify(body) === row.saved) return;
    await enqueue(() => api(`/sets/${row.id}`, { method: 'PUT', body }));
    patchRow(block.id, row.n, { saved: JSON.stringify(body) });
  };

  const saveNote = async () => {
    if (note.trim() === (workout.note ?? '')) return;
    const updated = await enqueue(() => api(`/workouts/${id}`, { method: 'PATCH', body: { note } }));
    setWorkout((w) => ({ ...w, note: updated.note }));
  };

  // Runs a save and shows its error, if any
  const attemptTo = async (job) => {
    try {
      setError(null);
      await job();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const tick = (block, row, i) => attemptTo(async () => {
    if (row.id != null) {
      patchRow(block.id, row.n, { busy: true });
      try {
        await enqueue(() => api(`/sets/${row.id}`, { method: 'DELETE' }));
        patchRow(block.id, row.n, { id: null, saved: null });
      } finally {
        patchRow(block.id, row.n, { busy: false });
      }
      return;
    }
    const body = payload(row, hintFor(block, i));
    patchRow(block.id, row.n, { busy: true, kg: String(body.weightKg), reps: String(body.reps) });
    try {
      const set = await enqueue(() => api(`/workouts/${id}/sets`, { method: 'POST', body: { ...body, exerciseId: block.id, setNumber: row.n } }));
      patchRow(block.id, row.n, savedRow(set));
    } finally {
      patchRow(block.id, row.n, { busy: false });
    }
  });

  const addExercise = (exercise) => {
    setPicking(false);
    if (!exercises.some((e) => e.id === exercise.id)) setExercises((all) => [...all, exercise]);
    setBlocks((all) => (all.some((b) => b.id === exercise.id) ? all : [...all, makeBlock(exercise)]));
    setOpen(exercise.id);
  };

  const addSet = (block) =>
    setBlocks((all) => all.map((b) => (b.id !== block.id ? b : { ...b, rows: [...b.rows, blankRow(b.rows.at(-1).n + 1)] })));

  const finish = async () => {
    const rows = blocks.flatMap((b) => b.rows);
    if (!rows.some((r) => r.id != null)) return setError('Tick at least one set before finishing, or discard this workout.');
    const unticked = rows.filter((r) => r.id == null && (r.kg || r.reps || r.rest || r.comment)).length;
    if (unticked && !(await confirm(`${plural(unticked, 'set')} filled in but not ticked won't be saved. Finish anyway?`, 'Finish'))) return;

    setLeaving(true);
    const ok = await attemptTo(async () => {
      for (const b of blocks) for (const r of b.rows) if (r.id != null) await saveEdit(b, r);
      await saveNote();
      await enqueue(() => api(`/workouts/${id}`, { method: 'PATCH', body: { finished: true } }));
    });
    if (ok) router.replace(`/history/${id}`);
    else setLeaving(false);
  };

  const discard = async () => {
    if (!(await confirm('Delete this workout and all its sets?', 'Delete'))) return;
    setLeaving(true);
    if (await attemptTo(() => enqueue(() => api(`/workouts/${id}`, { method: 'DELETE' })))) router.replace('/');
    else setLeaving(false);
  };

  const count = (b) => `${b.rows.filter((r) => r.id != null).length} of ${plural(b.rows.length, 'set')}`;

  const noteBox = wide ? (
    <Card style={{ gap: 10 }}>
      <T w={600}>Session note</T>
      <Input multiline aria-label="Session note" placeholder="How did today feel?" maxLength={500} value={note} onChangeText={setNote}
        onBlur={() => attemptTo(saveNote)} style={{ height: 96, paddingVertical: 12, fontSize: 15, textAlignVertical: 'top' }} />
    </Card>
  ) : (
    <Input aria-label="Session note" placeholder="Add a note for this session" maxLength={500} value={note} onChangeText={setNote}
      onBlur={() => attemptTo(saveNote)} style={{ backgroundColor: c.card, fontSize: 15 }} />
  );

  return (
    <Page gap={wide ? 24 : 12}>
      <View style={[s.between, wide && { alignItems: 'flex-end' }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <T size={14} color={c.muted}>{dayDate(workout.workout_date)} · {workout.finished_at ? 'finished' : 'in progress'}</T>
          <T role="heading" aria-level={1} w="d700" size={wide ? 34 : 24}>{workout.name ?? 'Workout'}</T>
        </View>
        <Button kind="outline" title="Discard" disabled={leaving} onPress={discard} />
        <Button title={wide ? 'Finish workout' : 'Finish'} disabled={leaving} onPress={finish} />
      </View>
      <ErrorText>{error}</ErrorText>

      <View style={wide ? { flexDirection: 'row', gap: 20, alignItems: 'flex-start' } : { gap: 12 }}>
        {!wide && noteBox}
        <View style={[{ gap: wide ? 16 : 12 }, wide && { flex: 1, minWidth: 0 }]}>
          {blocks.map((b) => {
            const isOpen = b.id === open;
            const last = b.last.length > 0;
            return (
              <Card key={b.id} style={{ padding: wide ? 20 : 14, gap: 12 }}>
                <Pressable role="button" aria-expanded={isOpen} onPress={() => setOpen(isOpen ? null : b.id)} style={s.between}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T role="heading" aria-level={2} w="d600" size={wide ? 20 : 18} color={isOpen ? c.lime : c.text}>{b.name}</T>
                    <T size={13} color={c.muted}>
                      {isOpen
                        ? last ? `Last time: ${setsText(b.last)}` : 'First time doing this one'
                        : count(b) + (last ? ` · last time ${setsText([topSet(b.last)])}` : '')}
                    </T>
                  </View>
                  <Icon name={isOpen ? 'up' : 'down'} color={c.muted} />
                </Pressable>
                {isOpen && (
                  <>
                    <Head wide={wide} />
                    {b.rows.map((r, i) => (
                      <SetRow key={r.n} row={r} hint={hintFor(b, i)} wide={wide}
                        onChange={(changes) => patchRow(b.id, r.n, changes)}
                        onBlur={() => r.id != null && attemptTo(() => saveEdit(b, r))}
                        onTick={() => tick(b, r, i)} />
                    ))}
                    <Button kind="soft" height={40} title="+ Add set" style={wide && { alignSelf: 'flex-start' }} onPress={() => addSet(b)} />
                  </>
                )}
              </Card>
            );
          })}
          <Button kind="dashed" height={52} icon="plus" title="Add exercise" onPress={() => setPicking(true)} />
        </View>
        {wide && (
          <View style={{ width: 280, gap: 16 }}>
            {noteBox}
            {blocks.length > 0 && (
              <Card style={{ gap: 12 }}>
                <T w={600}>This workout</T>
                {blocks.map((b) => (
                  <View key={b.id} style={s.between}>
                    <T size={14} style={{ flex: 1 }}>{b.name}</T>
                    <T size={14} color={b.rows.some((r) => r.id != null) ? c.lime : c.muted}>{count(b)}</T>
                  </View>
                ))}
              </Card>
            )}
          </View>
        )}
      </View>

      {picking && (
        <ExercisePicker title="Add exercise" allowCreate exercises={exercises.filter((e) => !blocks.some((b) => b.id === e.id))}
          onPick={addExercise} onClose={() => setPicking(false)} />
      )}
    </Page>
  );
}
