import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApi } from './api';
import { clock, dayDate, duration, groupByExercise, join, plural, rest } from './format';
import { c } from './theme';
import { Button, Card, Icon, s, Status, T, TextLink, useWide } from './ui';

const Cell = ({ w, flex, ...props }) => <T size={14} {...props} style={flex ? { flex: 1, minWidth: 0 } : { width: w }} />;

export default function WorkoutDetail({ id }) {
  const wide = useWide();
  const router = useRouter();
  const { data: workout, error, reload } = useApi(`/workouts/${id}`);
  if (!workout) return <Status error={error} onRetry={reload} />;

  const groups = groupByExercise(workout.sets);
  return (
    <View style={{ gap: 16 }}>
      <View style={{ gap: 4 }}>
        <T role="heading" aria-level={2} w="d700" size={wide ? 26 : 28}>{workout.name ?? 'Workout'}</T>
        <T size={14} color={c.muted}>
          {join(dayDate(workout.workout_date), clock(workout.started_at), duration(workout) ?? 'not finished', plural(workout.sets.length, 'set'))}
        </T>
      </View>
      <Button kind={workout.finished_at ? 'soft' : 'primary'} title={workout.finished_at ? 'Edit workout' : 'Continue workout'} style={{ alignSelf: 'flex-start' }} onPress={() => router.push(`/log/${id}`)} />
      {workout.note && (
        <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, backgroundColor: c.raised }}>
          <Icon name="note" size={18} color={c.lime} /><T size={14} style={{ flex: 1 }}>{workout.note}</T>
        </View>
      )}
      {groups.length === 0 && <T color={c.muted}>No sets logged.</T>}
      {groups.map((g, i) => {
        const body = (
          <>
            <View style={s.between}>
              <T role="heading" aria-level={3} w={wide ? 600 : 'd600'} size={wide ? 16 : 17}>{g.name}</T>
              <TextLink size={13} href={`/progress?exercise=${g.id}`}>Progress ›</TextLink>
            </View>
            {wide && (
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <Cell w={40} size={12} color={c.muted}>SET</Cell><Cell w={110} size={12} color={c.muted}>KG × REPS</Cell>
                <Cell w={80} size={12} color={c.muted}>REST</Cell><Cell flex size={12} color={c.muted}>COMMENT</Cell>
              </View>
            )}
            {g.sets.map((set, n) => (
              <View key={set.id} style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <Cell w={wide ? 40 : 20} color={c.muted}>{n + 1}</Cell>
                  {wide ? (
                    <>
                      <Cell w={110}>{Number(set.weight_kg)} × {set.reps}</Cell>
                      <Cell w={80} color={c.muted}>{rest(set.rest_seconds)}</Cell>
                      <Cell flex>{set.comment}</Cell>
                    </>
                  ) : (
                    <>
                      <Cell flex>{Number(set.weight_kg)} kg × {set.reps}</Cell>
                      <T size={13} color={c.muted}>{set.rest_seconds == null ? '—' : `rest ${rest(set.rest_seconds)}`}</T>
                    </>
                  )}
                </View>
                {!wide && set.comment && <T size={13} color={c.muted} style={{ paddingLeft: 32 }}>{set.comment}</T>}
              </View>
            ))}
          </>
        );
        return wide
          ? <View key={g.id} style={[{ gap: 8 }, i > 0 && { paddingTop: 16, borderTopWidth: 1, borderColor: c.border }]}>{body}</View>
          : <Card key={g.id} style={{ padding: 14, gap: 8 }}>{body}</Card>;
      })}
    </View>
  );
}
