import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { clearActive, setActive } from '../../src/active';
import { api } from '../../src/api';
import ExerciseForm from '../../src/ExerciseForm';
import ExercisePicker from '../../src/ExercisePicker';
import { dayDate, groupByExercise, join, parseRest, plural, rest, setsText, topSet, typeRest } from '../../src/format';
import { drafts, takeHandOff } from '../../src/handoff';
import { changes, sameWeight, wasText } from '../../src/repeat';
import { accentFor, c, font, mix, surface } from '../../src/theme';
import { Button, Card, confirm, ErrorText, H1, H2, Icon, IconButton, Input, Page, Ring, s, Status, T, useWide } from '../../src/ui';

// A row is one set. It has an id once it's ticked, which means it's saved in the database.
const blankRow = (n) => ({ n, id: null, kg: '', reps: '', rest: '', comment: '', saved: null, busy: false });

// The number saved with a set. Deleting a set leaves a gap, so the screen shows its position instead.
const nextNumber = (rows) => (rows.at(-1)?.n ?? 0) + 1;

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

// Adds empty rows up to last time's number of sets, unless the workout is already finished
const makeBlock = (exercise, sets = [], finished = false) => {
  const rows = sets.map(savedRow).sort((a, b) => a.n - b.n);
  const target = finished ? 0 : exercise.last_sets.length || 3;
  while (rows.length < target) rows.push(blankRow(nextNumber(rows)));
  return { id: exercise.id, name: exercise.name, last: exercise.last_sets, rows };
};

// Did this exercise come from the workout you're repeating?
const isCopied = (block) => block.rows.some((r) => r.was);

// Has a ticked set been changed since it was saved?
const isEdited = (row) => {
  try {
    return row.id != null && JSON.stringify(payload(row)) !== row.saved;
  } catch {
    return true; // half-typed
  }
};

// Puts back what wasn't saved yet, after visiting another tab or reopening the page.
// Ticked sets come from the server, plus any edit that hadn't reached it.
const withDraft = (loaded, draft, exercises) => {
  if (!draft) return loaded;
  const kept = draft.map((d) => {
    const exercise = exercises.find((e) => e.id === d.id);
    if (!exercise) return null; // deleted since
    const saved = (loaded.find((b) => b.id === d.id)?.rows.filter((r) => r.id != null) ?? []).map((row) => {
      const { was, said } = d.rows.find((x) => x.n === row.n) ?? {};
      const r = { ...row, was, said }; // the server doesn't know what a set was copied from
      const mine = d.rows.find((x) => x.id === r.id);
      return mine && mine.saved === r.saved && isEdited(mine) ? { ...mine, busy: false } : r;
    });
    const unsaved = d.rows.filter((r) => r.id == null && !saved.some((x) => x.n === r.n)).map((r) => ({ ...r, busy: false }));
    return { ...d, name: exercise.name, last: exercise.last_sets, rows: [...saved, ...unsaved].sort((a, b) => a.n - b.n) };
  });
  return [...kept.filter((b) => b?.rows.length), ...loaded.filter((b) => !draft.some((d) => d.id === b.id))];
};

// Saves run one at a time, in order. Shared, so coming back to this screen waits for any still running.
let queue = Promise.resolve();
const enqueue = (job) => {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
};

// The grey suggestion in an empty box: the number it was copied with, or your previous set's weight and last time's reps
const hintFor = (block, i) => {
  if (i < 0) return { kg: '', reps: '' };
  const copied = block.rows[i]?.was;
  if (copied) return { kg: copied.kg, reps: copied.reps };
  const before = hintFor(block, i - 1);
  const prev = block.rows[i - 1];
  const last = block.last[i] ?? block.last.at(-1);
  return {
    kg: prev?.kg || String(last?.weight_kg ?? before.kg),
    reps: String(last?.reps ?? (prev?.reps || before.reps)),
  };
};

// What the API expects. Throws a readable message if a box doesn't make sense.
function payload(row, hint = { kg: '', reps: '' }, position = row.n) {
  const kg = row.kg.trim() || hint.kg;
  const reps = row.reps.trim() || hint.reps;
  const restSeconds = parseRest(row.rest);
  if (kg === '' || !Number.isFinite(Number(kg.replace(',', '.')))) throw new Error(`Set ${position}: enter a weight in kg`);
  if (!/^\d+$/.test(reps) || Number(reps) < 1) throw new Error(`Set ${position}: enter the number of reps`);
  if (Number.isNaN(restSeconds)) throw new Error(`Set ${position}: write rest like 1:30`);
  return { weightKg: Number(kg.replace(',', '.')), reps: Number(reps), restSeconds, comment: row.comment };
}

// Looks like 13px text, but the box is really 16px so iPhones don't zoom in when you tap it
const SMALL = { width: '123%', height: 39, flexShrink: 0, paddingHorizontal: 4, transform: [{ scale: 0.8125 }], transformOrigin: '0% 0%' };

function SetRow({ row, position, hint, copied, wide, onChange, onBlur, onTick, onDelete }) {
  const done = row.id != null;
  const diff = changes(row);
  const note = row.was ? wasText(row) : copied ? 'new set' : '';
  // Leaving the rest box tidies it: '90' becomes '1:30'
  const leaveRest = () => {
    if (row.rest) onChange({ rest: rest(parseRest(row.rest)) });
    onBlur();
  };
  const box = (key, label, placeholder, flex) => (
    <Input value={row[key]} editable={!row.busy} placeholder={placeholder} aria-label={`Set ${position} ${label}`}
      selectTextOnFocus inputMode={key === 'kg' ? 'decimal' : 'numeric'}
      onChangeText={(text) => onChange({ [key]: key === 'rest' ? typeRest(text) : text })} onBlur={key === 'rest' ? leaveRest : onBlur}
      style={[{ height: 40, borderRadius: 10, paddingHorizontal: 2, textAlign: 'center', fontFamily: font.d600 },
        done && { backgroundColor: c.bg }, diff[key] && { color: c.lime }, flex]} />
  );
  const comment = (
    <Input value={row.comment} editable={!row.busy} placeholder={row.said ? `Last time: ${row.said}` : 'Add a comment…'} aria-label={`Set ${position} comment`} maxLength={200}
      onChangeText={(text) => onChange({ comment: text })} onBlur={onBlur}
      style={[{ borderRadius: 10, backgroundColor: 'transparent' }, wide ? { flex: 1, height: 40, paddingHorizontal: 10, fontSize: 14 } : SMALL]} />
  );
  const remove = <IconButton icon="trash" label={`Delete set ${position}`} disabled={row.busy} onPress={onDelete} style={{ height: wide ? 36 : 32 }} />;
  const size = (w) => (wide ? { width: w } : { flex: 1 });
  return (
    <View style={[{ marginHorizontal: -6, padding: 6, borderRadius: 14, backgroundColor: done ? c.limeSoft : 'transparent' }, !wide && { paddingBottom: 0 }]}>
      <View style={[s.row, { gap: wide ? 10 : 6 }]}>
        <T w="d700" size={14} color={done ? c.lime : c.muted} style={{ width: 16, textAlign: 'center' }}>{position}</T>
        {box('kg', 'weight in kg', hint.kg, size(84))}
        {box('reps', 'reps', hint.reps, size(72))}
        {box('rest', 'rest time', 'm:ss', size(80))}
        {wide && comment}
        <Pressable role="checkbox" aria-checked={done} aria-label={`Set ${position} done`} disabled={row.busy} onPress={onTick}
          style={{ width: 44, height: 40, borderRadius: 10, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', opacity: row.busy ? 0.5 : 1,
            borderColor: done ? c.lime : c.strong, backgroundColor: done ? c.lime : c.raised,
            boxShadow: done ? '0px 0px 16px -4px rgba(212,242,90,0.9)' : undefined }}>
          <Icon name="check" size={18} color={done ? c.onLime : c.faint} stroke={2.6} />
        </Pressable>
        {wide && remove}
      </View>
      {!wide && (
        <View style={[s.row, { paddingLeft: 22 }]}>
          <View style={{ flex: 1, height: 32, overflow: 'hidden' }}>{comment}</View>
          {note !== '' && <T size={12} w={500} color={c.lime} style={{ paddingLeft: 8 }}>{note}</T>}
          {remove}
        </View>
      )}
      {wide && note !== '' && <T size={12} w={500} color={c.lime} style={{ paddingLeft: 26, paddingTop: 4 }}>{note}</T>}
    </View>
  );
}

const Head = ({ wide }) => (
  <View style={[s.row, { gap: wide ? 10 : 6 }, { marginBottom: -4 }]}>
    {[['', 16], ['kg', wide && 84], ['reps', wide && 72], ['rest', wide && 80], [wide ? 'comment' : null], ['', 44], [wide ? '' : null, 44]].map(([label, w], i) =>
      label === null ? null : (
        <T key={i} size={12} color={c.muted}
          style={[w ? { width: w } : { flex: 1 }, i > 0 && i < 4 && { textAlign: 'center' }]}>{label}</T>
      ))}
  </View>
);

// Minutes since you started, kept up to date while you train
function Elapsed({ since }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  return <T size={12} color={c.muted}>{Math.max(0, Math.floor((now - new Date(since)) / 60000))} min</T>;
}

// Starts fresh for each workout, so sets never carry over when you jump from one to another
export default function LogScreen() {
  const { id } = useLocalSearchParams();
  return <Log key={id} id={id} />;
}

function Log({ id }) {
  const router = useRouter();
  const wide = useWide();
  const [started] = useState(() => takeHandOff(id)); // set only when you've just started this workout
  const [workout, setWorkout] = useState(started?.workout ?? null);
  const [exercises, setExercises] = useState(started?.exercises ?? []);
  const [copy] = useState(() => (started ? drafts.get(id) : null)); // filled in already if you're repeating a workout
  const [blocks, setBlocks] = useState(copy?.blocks ?? []);
  const [open, setOpen] = useState(copy?.open ?? null);
  const [from, setFrom] = useState(copy?.from ?? null); // the workout this one was copied from
  const [note, setNote] = useState('');
  const [renaming, setRenaming] = useState(null); // the new name while you type it
  const [error, setError] = useState(null);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const patchRow = (blockId, n, changes) =>
    setBlocks((all) => all.map((b) => b.id !== blockId ? b
      : { ...b, rows: b.rows.map((r) => (r.n === n ? { ...r, ...changes } : r)) }));

  const saveEdit = async (block, row) => {
    const body = payload(row, undefined, block.rows.findIndex((r) => r.n === row.n) + 1);
    if (JSON.stringify(body) === row.saved) return;
    await enqueue(() => api(`/sets/${row.id}`, { method: 'PUT', body }));
    patchRow(block.id, row.n, { saved: JSON.stringify(body) });
  };

  const saveNote = async (text = note, saved = workout.note) => {
    if (text.trim() === (saved ?? '')) return;
    const updated = await enqueue(() => api(`/workouts/${id}`, { method: 'PATCH', body: { note: text } }));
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

  useEffect(() => {
    if (String(started?.workout.id) === String(id)) return;
    let current = true;
    queue.then(() => Promise.all([api(`/workouts/${id}`), api(`/exercises?excludeWorkout=${id}`)])).then(([w, all]) => {
      if (!current) return;
      const draft = drafts.get(id);
      const saved = groupByExercise(w.sets).map((g) => makeBlock(all.find((e) => e.id === g.id), g.sets, Boolean(w.finished_at)));
      const loaded = withDraft(saved, draft?.blocks, all);
      if (w.finished_at) clearActive(id);
      else setActive(w.id);
      setWorkout(w);
      setExercises(all);
      setBlocks(loaded);
      setFrom(draft?.from ?? null);
      setOpen(draft ? draft.open : loaded.at(-1)?.id ?? null);
      const noteText = draft && draft.savedNote === w.note ? draft.note : w.note ?? '';
      setNote(noteText);
      // Send anything that was typed but hadn't been saved when the page closed
      attemptTo(async () => {
        await saveNote(noteText, w.note);
        for (const b of loaded) for (const r of b.rows) if (isEdited(r)) await saveEdit(b, r);
      });
    }).catch((err) => {
      if (err.status === 404) clearActive(id);
      if (current) setError(err.message);
    });
    return () => { current = false; };
  }, [id, attempt, started]);

  useEffect(() => {
    if (workout) drafts.set(id, { blocks, open, note, savedNote: workout.note, from });
  }, [id, workout, blocks, open, note, from]);

  if (!workout) return <Page><Status error={error} onRetry={() => { setError(null); setAttempt((n) => n + 1); }} /></Page>;

  // Leaving the name box saves it. A blank name keeps the old one.
  const rename = () => {
    const before = workout.name;
    const name = renaming.trim();
    setRenaming(null);
    if (!name || name === before) return;
    setWorkout((w) => ({ ...w, name }));
    attemptTo(async () => {
      try {
        await enqueue(() => api(`/workouts/${id}`, { method: 'PATCH', body: { name } }));
      } catch (err) {
        setWorkout((w) => ({ ...w, name: before }));
        throw err;
      }
    });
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
    const body = payload(row, hintFor(block, i), i + 1);
    patchRow(block.id, row.n, { busy: true, kg: String(body.weightKg), reps: String(body.reps) });
    try {
      const set = await enqueue(() => api(`/workouts/${id}/sets`, { method: 'POST', body: { ...body, exerciseId: block.id, setNumber: row.n } }));
      patchRow(block.id, row.n, savedRow(set));
    } finally {
      patchRow(block.id, row.n, { busy: false });
    }
  });

  // Removes a set for good. An exercise with no sets left goes too.
  const removeSet = async (block, row, i) => {
    const filled = row.id != null || row.kg || row.reps || row.rest || row.comment;
    if (filled && !(await confirm(`Delete set ${i + 1} of ${block.name}?`, 'Delete'))) return;
    await attemptTo(async () => {
      if (row.id != null) {
        patchRow(block.id, row.n, { busy: true });
        try {
          await enqueue(() => api(`/sets/${row.id}`, { method: 'DELETE' }));
        } catch (err) {
          patchRow(block.id, row.n, { busy: false });
          throw err;
        }
      }
      setBlocks((all) => all
        .map((b) => (b.id !== block.id ? b : { ...b, rows: b.rows.filter((r) => r.n !== row.n) }))
        .filter((b) => b.rows.length > 0));
    });
  };

  const addExercise = (exercise) => {
    setPicking(false);
    if (!exercises.some((e) => e.id === exercise.id)) setExercises((all) => [...all, exercise]);
    setBlocks((all) => (all.some((b) => b.id === exercise.id) ? all : [...all, makeBlock(exercise)]));
    setOpen(exercise.id);
  };

  const exerciseChanged = (changed) => {
    setExercises((all) => all.map((e) => (e.id === changed.id ? { ...e, ...changed } : e)));
    setBlocks((all) => all.map((b) => (b.id === changed.id ? { ...b, name: changed.name } : b)));
    setEditing(null);
  };

  const exerciseDeleted = (exerciseId) => {
    setExercises((all) => all.filter((e) => e.id !== exerciseId));
    setBlocks((all) => all.filter((b) => b.id !== exerciseId));
    setEditing(null);
  };

  // In a copied exercise, a new set starts with the numbers of the one before it
  const addSet = (block) =>
    setBlocks((all) => all.map((b) => {
      if (b.id !== block.id) return b;
      const { kg, reps, rest: time } = b.rows.at(-1);
      return { ...b, rows: [...b.rows, { ...blankRow(nextNumber(b.rows)), ...(isCopied(b) && { kg, reps, rest: time }) }] };
    }));

  // Puts the copied sets back. Ticked ones are saved already, so they stay as they are.
  const reset = async () => {
    if (!(await confirm(`Put the numbers from ${dayDate(from.date)} back? Sets you've ticked stay as they are.`, 'Reset'))) return;
    setBlocks((all) => {
      const ticked = (b) => b?.rows.filter((r) => r.id != null || r.busy) ?? [];
      const copied = from.blocks.map((b) => {
        const mine = all.find((x) => x.id === b.id);
        const kept = ticked(mine);
        const rows = [...kept, ...b.rows.filter((r) => !kept.some((k) => k.n === r.n))].sort((x, y) => x.n - y.n);
        return { ...(mine ?? b), rows };
      });
      const added = all.filter((b) => !from.blocks.some((x) => x.id === b.id)).map((b) => ({ ...b, rows: ticked(b) }));
      return [...copied, ...added.filter((b) => b.rows.length > 0)];
    });
  };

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
    if (!ok) return setLeaving(false);
    drafts.delete(id);
    clearActive(id);
    router.replace(from ? `/history/${id}?from=${from.id}` : `/history/${id}`);
  };

  const discard = async () => {
    if (!(await confirm('Delete this workout and all its sets?', 'Delete'))) return;
    setLeaving(true);
    if (!(await attemptTo(() => enqueue(() => api(`/workouts/${id}`, { method: 'DELETE' }))))) return setLeaving(false);
    drafts.delete(id);
    clearActive(id);
    router.replace('/');
  };

  const allRows = blocks.flatMap((b) => b.rows);
  const doneCount = allRows.filter((r) => r.id != null).length;
  const finishTitle = workout.finished_at ? 'Done' : wide ? 'Finish workout' : 'Finish';
  const count = (b) => `${b.rows.filter((r) => r.id != null).length} of ${plural(b.rows.length, 'set')}`;

  const noteBox = wide ? (
    <Card style={{ gap: 10 }}>
      <H2>Session note</H2>
      <Input multiline aria-label="Session note" placeholder="How did today feel?" maxLength={500} value={note} onChangeText={setNote}
        onBlur={() => attemptTo(saveNote)} style={{ height: 96, paddingVertical: 12, fontSize: 15, textAlignVertical: 'top' }} />
    </Card>
  ) : (
    <Input aria-label="Session note" placeholder="Add a note for this session" maxLength={500} value={note} onChangeText={setNote}
      onBlur={() => attemptTo(saveNote)} />
  );

  // Phones: progress and Finish stay within reach of your thumb
  const footer = !wide && (
    <View style={[surface, s.between, { marginHorizontal: 14, paddingVertical: 6, paddingRight: 6, paddingLeft: 14, borderRadius: 17 }]}>
      <View>
        <H2>{doneCount} of {plural(allRows.length, 'set')}</H2>
        {!workout.finished_at && <Elapsed since={workout.started_at} />}
      </View>
      <Button title={finishTitle} height={40} disabled={leaving} onPress={finish} style={{ minWidth: 100 }} />
    </View>
  );

  return (
    <Page gap={wide ? 18 : 10} footer={footer} accent={accentFor(workout.name)}>
      <View style={[s.between, wide && { alignItems: 'flex-end' }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={13} color={c.muted}>{dayDate(workout.workout_date)} · {workout.finished_at ? 'finished' : 'in progress'}</T>
          {renaming === null ? (
            <Pressable role="button" aria-label="Rename workout" onPress={() => setRenaming(workout.name ?? '')}
              style={[s.row, { gap: 8, minHeight: 34, alignSelf: 'flex-start', maxWidth: '100%' }]}>
              <View style={{ flexShrink: 1 }}><H1>{workout.name ?? 'Workout'}</H1></View>
              <Icon name="edit" size={17} color={c.muted} />
            </Pressable>
          ) : (
            <Input autoFocus selectTextOnFocus aria-label="Workout name" placeholder="Workout name" maxLength={50} returnKeyType="done"
              value={renaming} onChangeText={setRenaming} onBlur={rename} style={{ fontFamily: font.d700, fontSize: 20, maxWidth: 420 }} />
          )}
        </View>
        {wide ? <Button kind="outline" title={workout.finished_at ? 'Delete workout' : 'Discard'} disabled={leaving} onPress={discard} />
          : <IconButton icon="trash" label="Delete workout" disabled={leaving} onPress={discard} style={{ backgroundColor: c.raised }} />}
        {wide && <Button title={finishTitle} disabled={leaving} onPress={finish} />}
      </View>
      <ErrorText>{error}</ErrorText>
      {from && !workout.finished_at && (
        <View style={[s.row, { gap: 10, paddingLeft: 12, paddingRight: 4, borderRadius: 14, backgroundColor: c.limeSoft }]}>
          <Icon name="repeat" size={18} color={c.lime} />
          <T size={13} style={{ flex: 1 }}>Copied from <T size={13} w={600}>{dayDate(from.date)}</T></T>
          <Pressable role="button" onPress={reset} style={{ height: 44, paddingHorizontal: 10, justifyContent: 'center' }}>
            <T size={13} w={500} color={c.lime}>Reset</T>
          </Pressable>
        </View>
      )}

      <View style={wide ? { flexDirection: 'row', gap: 20, alignItems: 'flex-start' } : { gap: 10 }}>
        {!wide && noteBox}
        <View style={[{ gap: 10 }, wide && { flex: 1, minWidth: 0 }]}>
          {blocks.map((b) => {
            const isOpen = b.id === open;
            const last = b.last.length > 0;
            const copied = isCopied(b);
            const same = isOpen && sameWeight(b.rows);
            const own = exercises.find((e) => e.id === b.id && e.is_custom);
            return (
              <Card key={b.id} style={{ gap: 8 }}>
                <View style={s.row}>
                  <Pressable role="button" aria-expanded={isOpen} onPress={() => setOpen(isOpen ? null : b.id)} style={[s.between, { flex: 1, minWidth: 0 }]}>
                    <Ring done={b.rows.filter((r) => r.id != null).length} total={b.rows.length} />
                    <View style={{ flex: 1 }}>
                      <H2 color={isOpen ? c.lime : c.text}>{b.name}</H2>
                      <T size={12} color={c.muted}>
                        {isOpen
                          ? last ? `Last time: ${setsText(b.last)}` : 'First time doing this one'
                          : copied ? join(plural(b.rows.length, 'set'), b.rows[0].kg && `${b.rows[0].kg} kg`, b.rows[0].rest && `rest ${b.rows[0].rest}`)
                          : last ? `Last time ${setsText([topSet(b.last)])}` : 'First time doing this one'}
                      </T>
                    </View>
                    <Icon name={isOpen ? 'up' : 'down'} color={c.muted} />
                  </Pressable>
                  {own && <IconButton icon="edit" label={`Edit ${b.name}`} onPress={() => setEditing(own)} style={{ marginRight: -8 }} />}
                </View>
                {isOpen && (
                  <>
                    <Head wide={wide} />
                    {b.rows.map((r, i) => (
                      <SetRow key={r.n} row={r} position={i + 1} hint={hintFor(b, i)} copied={copied} wide={wide}
                        onChange={(changes) => patchRow(b.id, r.n, changes)}
                        onBlur={() => r.id != null && attemptTo(() => saveEdit(b, r))}
                        onTick={() => tick(b, r, i)} onDelete={() => removeSet(b, r, i)} />
                    ))}
                    {same && (
                      <Pressable role="button" onPress={() => same.numbers.forEach((n) => patchRow(b.id, n, { kg: same.kg }))}
                        style={{ height: 38, paddingHorizontal: 16, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: mix(c.lime, c.raised, 0.12), alignSelf: wide ? 'flex-start' : 'stretch' }}>
                        <T size={13} w={600} color={c.lime}>Use {same.kg} kg for the next {same.numbers.length === 1 ? 'set' : `${same.numbers.length} sets`} too</T>
                      </Pressable>
                    )}
                    <Button kind="soft" height={38} title="+ Add set" style={wide && { alignSelf: 'flex-start' }} onPress={() => addSet(b)} />
                  </>
                )}
              </Card>
            );
          })}
          <Button kind="add" icon="plus" title="Add exercise" onPress={() => setPicking(true)} />
        </View>
        {wide && (
          <View style={{ width: 280, gap: 16 }}>
            {noteBox}
            {blocks.length > 0 && (
              <Card style={{ gap: 12 }}>
                <H2>This workout</H2>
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
          onPick={addExercise} onChanged={exerciseChanged} onDeleted={exerciseDeleted} onClose={() => setPicking(false)} />
      )}
      {editing && <ExerciseForm exercise={editing} onSaved={exerciseChanged} onDeleted={exerciseDeleted} onClose={() => setEditing(null)} />}
    </Page>
  );
}
