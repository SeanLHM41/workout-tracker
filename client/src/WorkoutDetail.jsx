import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { clearActive } from './active';
import { api, useApi } from './api';
import { clock, dayDate, duration, groupByExercise, join, plural, rest, topSet, weekday } from './format';
import { drafts } from './handoff';
import { compare, useRepeat } from './repeat';
import { accentFor, c, mix } from './theme';
import { Banner, Button, Card, confirm, ErrorText, H2, Icon, IconButton, s, Status, T, TextLink, useWide } from './ui';

const Stat = ({ label, value, first }) => (
  <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 4, borderLeftWidth: first ? 0 : 1, borderColor: c.border }}>
    <T w="d700" size={17} numberOfLines={1}>{value}</T>
    <T size={12} color={c.muted}>{label}</T>
  </View>
);

function SetLine({ set, position, top, accent }) {
  return (
    <View style={{ gap: 4, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 11, backgroundColor: top ? mix(accent, c.raised, 0.14) : c.raised }}>
      <View style={[s.row, { gap: 8 }]}>
        <T w="d700" size={13} color={top ? accent : c.muted} style={{ width: 16, textAlign: 'center' }}>{position}</T>
        <T style={{ flex: 1 }} color={c.muted}>
          <T w="d600" size={15}>{Number(set.weight_kg)}</T> kg × <T w="d600" size={15}>{set.reps}</T>
        </T>
        {top && (
          <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 9, backgroundColor: accent }}>
            <T size={10} w={600} color={c.onLime}>TOP</T>
          </View>
        )}
        {set.rest_seconds != null && (
          <View aria-label={`Rest ${rest(set.rest_seconds)}`} style={[s.row, { gap: 5 }]}>
            <Icon name="clock" size={13} color={c.muted} /><T size={12} color={c.muted}>{rest(set.rest_seconds)}</T>
          </View>
        )}
      </View>
      {set.comment && <T size={13} color={c.muted} style={{ paddingLeft: 24 }}>{set.comment}</T>}
    </View>
  );
}

// Shown right after finishing a repeated workout
function Changes({ workout, source }) {
  const { data: before } = useApi(`/workouts/${source}`);
  if (!before) return null; // still loading, or deleted since
  const found = compare(before.sets, workout.sets);
  return (
    <>
      <Card style={{ gap: 0 }}>
        <View style={[s.between, { paddingBottom: 6 }]}>
          <H2 style={{ flex: 1 }}>Changed since {dayDate(before.workout_date)}</H2>
          <T size={12} color={c.muted}>{plural(found.length, 'set')}</T>
        </View>
        {found.length === 0 && <T color={c.muted}>Same weights, reps and rest as last time.</T>}
        {found.map((f, i) => (
          <View key={f.key} style={[s.between, { paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderColor: c.border }]}>
            <View style={{ flex: 1 }}><T>{f.name}</T><T size={12} color={c.muted}>Set {f.n}</T></View>
            <View style={{ alignItems: 'flex-end' }}>
              <T size={12} color={c.muted}>{f.from}</T>
              <T w={600} color={f.to === 'Skipped' ? c.muted : c.lime}>{f.to}</T>
            </View>
          </View>
        ))}
      </Card>
      <View style={[s.row, { gap: 10, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.limeSoft }]}>
        <Icon name="repeat" size={18} color={c.lime} />
        <T size={13} style={{ flex: 1 }}><T size={13} w={600}>Next {weekday(workout.workout_date)}</T> will offer this workout to repeat.</T>
      </View>
    </>
  );
}

export default function WorkoutDetail({ id, onDeleted }) {
  const wide = useWide();
  const router = useRouter();
  const { data: workout, error, reload } = useApi(`/workouts/${id}`);
  const { from } = useLocalSearchParams();
  const { repeat, busy: repeating, error: repeatError } = useRepeat();
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  if (!workout) return <Status error={error} onRetry={reload} />;

  const name = workout.name ?? 'Workout';
  const accent = accentFor(name);
  const groups = groupByExercise(workout.sets);
  const volume = workout.sets.reduce((sum, set) => sum + Number(set.weight_kg) * set.reps, 0);

  const remove = async () => {
    if (!(await confirm(`Delete ${name} from ${dayDate(workout.workout_date)} and all its sets?`, 'Delete'))) return;
    setBusy(true);
    setProblem(null);
    try {
      await api(`/workouts/${id}`, { method: 'DELETE' });
      drafts.delete(String(id));
      clearActive(id);
      onDeleted();
    } catch (err) {
      setProblem(err.message);
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <Banner accent={accent} title={name} level={wide ? 2 : 1} note={join(dayDate(workout.workout_date), clock(workout.started_at))} />
      <Card style={{ flexDirection: 'row', gap: 0, paddingVertical: 10, paddingHorizontal: 0 }}>
        <Stat first label="Time" value={duration(workout) ?? 'Ongoing'} />
        <Stat label={workout.sets.length === 1 ? 'Set' : 'Sets'} value={workout.sets.length} />
        <Stat label="kg lifted" value={Math.round(volume).toLocaleString()} />
      </Card>
      {workout.finished_at && workout.sets.length > 0 && !from && (
        <Button icon="repeat" title="Repeat this workout" disabled={busy || repeating} onPress={() => repeat(id)} />
      )}
      <ErrorText>{repeatError}</ErrorText>
      <View style={[s.row, { gap: 10 }]}>
        <Button kind={workout.finished_at ? 'soft' : 'primary'} icon={workout.finished_at ? 'edit' : 'right'} style={{ flex: 1 }}
          title={workout.finished_at ? 'Edit workout' : 'Continue workout'} disabled={busy} onPress={() => router.push(`/log/${id}`)} />
        <IconButton icon="trash" label="Delete workout" color={c.error} disabled={busy} onPress={remove}
          style={{ backgroundColor: c.raised }} />
      </View>
      <ErrorText>{problem}</ErrorText>
      {workout.note && (
        <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 2, paddingHorizontal: 6 }}>
          <Icon name="note" size={18} color={accent} /><T style={{ flex: 1 }}>{workout.note}</T>
        </View>
      )}
      {from && workout.finished_at && <Changes workout={workout} source={from} />}
      {groups.length === 0 && <T color={c.muted}>No sets logged.</T>}
      {groups.map((g) => {
        const top = topSet(g.sets);
        // Only worth pointing out when the sets weren't all the same
        const varied = g.sets.some((set) => Number(set.weight_kg) !== Number(top.weight_kg) || set.reps !== top.reps);
        return (
          <Card key={g.id} style={{ gap: 7 }}>
            <View style={[s.between, { paddingHorizontal: 4, paddingBottom: 4 }]}>
              <H2 aria-level={wide ? 3 : 2} style={{ flex: 1 }}>{g.name}</H2>
              <TextLink href={`/progress?exercise=${g.id}`}>Progress</TextLink>
            </View>
            {g.sets.map((set, i) => <SetLine key={set.id} set={set} position={i + 1} top={varied && set === top} accent={accent} />)}
          </Card>
        );
      })}
    </View>
  );
}
