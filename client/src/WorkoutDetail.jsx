import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { api, useApi } from './api';
import { clock, dayDate, duration, groupByExercise, join, plural, rest, topSet } from './format';
import { drafts } from './handoff';
import { accentFor, c } from './theme';
import { Button, Card, confirm, ErrorText, Icon, IconButton, s, Status, T, TextLink, useWide, Watermark } from './ui';

const Stat = ({ label, value }) => (
  <View style={{ flex: 1, gap: 2, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
    <T w="d700" size={20} numberOfLines={1}>{value}</T>
    <T size={12} color={c.muted}>{label}</T>
  </View>
);

function SetLine({ set, position, top, accent }) {
  return (
    <View style={{ gap: 6, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, backgroundColor: c.raised }}>
      <View style={[s.row, { gap: 8 }]}>
        <T w="d700" size={15} color={top ? accent : c.faint} style={{ width: 16, textAlign: 'center' }}>{position}</T>
        <T style={{ flex: 1 }} color={c.muted}>
          <T w="d600" size={18}>{Number(set.weight_kg)}</T> kg × <T w="d600" size={18}>{set.reps}</T>
        </T>
        {top && (
          <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: accent }}>
            <T size={11} w={600} color={c.onLime}>TOP</T>
          </View>
        )}
        {set.rest_seconds != null && (
          <View aria-label={`Rest ${rest(set.rest_seconds)}`} style={[s.row, { gap: 5 }]}>
            <Icon name="clock" size={14} color={c.muted} /><T size={13} color={c.muted}>{rest(set.rest_seconds)}</T>
          </View>
        )}
      </View>
      {set.comment && <T size={14} color={c.muted} style={{ paddingLeft: 24 }}>{set.comment}</T>}
    </View>
  );
}

export default function WorkoutDetail({ id, onDeleted }) {
  const wide = useWide();
  const router = useRouter();
  const { data: workout, error, reload } = useApi(`/workouts/${id}`);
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
      onDeleted();
    } catch (err) {
      setProblem(err.message);
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={{ minHeight: 120, padding: 20, gap: 4, borderRadius: 24, overflow: 'hidden', justifyContent: 'flex-end', backgroundColor: accent }}>
        <Watermark />
        <T size={14} w={500} color={c.onLime}>{join(dayDate(workout.workout_date), clock(workout.started_at))}</T>
        <T role="heading" aria-level={wide ? 2 : 1} w="d700" size={30} color={c.onLime}>{name}</T>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Stat label="Time" value={duration(workout) ?? 'Ongoing'} />
        <Stat label={workout.sets.length === 1 ? 'Set' : 'Sets'} value={workout.sets.length} />
        <Stat label="kg lifted" value={Math.round(volume).toLocaleString()} />
      </View>
      <View style={[s.row, { gap: 10 }]}>
        <Button kind={workout.finished_at ? 'soft' : 'primary'} height={48} icon={workout.finished_at ? 'edit' : 'right'} style={{ flex: 1 }}
          title={workout.finished_at ? 'Edit workout' : 'Continue workout'} disabled={busy} onPress={() => router.push(`/log/${id}`)} />
        <IconButton icon="trash" label="Delete workout" color={c.error} disabled={busy} onPress={remove}
          style={{ width: 48, height: 48, backgroundColor: c.raised }} />
      </View>
      <ErrorText>{problem}</ErrorText>
      {workout.note && (
        <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
          <Icon name="note" size={18} color={accent} /><T style={{ flex: 1 }}>{workout.note}</T>
        </View>
      )}
      {groups.length === 0 && <T color={c.muted}>No sets logged.</T>}
      {groups.map((g) => {
        const top = topSet(g.sets);
        // Only worth pointing out when the sets weren't all the same
        const varied = g.sets.some((set) => Number(set.weight_kg) !== Number(top.weight_kg) || set.reps !== top.reps);
        return (
          <Card key={g.id} style={{ padding: 14, gap: 8, borderRadius: 20 }}>
            <View style={[s.between, { paddingHorizontal: 4, paddingBottom: 4 }]}>
              <View style={{ flex: 1, gap: 2 }}>
                <T role="heading" aria-level={wide ? 3 : 2} w="d600" size={19}>{g.name}</T>
                <T size={13} color={c.muted}>{plural(g.sets.length, 'set')}</T>
              </View>
              <TextLink href={`/progress?exercise=${g.id}`}>Progress ›</TextLink>
            </View>
            {g.sets.map((set, i) => <SetLine key={set.id} set={set} position={i + 1} top={varied && set === top} accent={accent} />)}
          </Card>
        );
      })}
    </View>
  );
}
