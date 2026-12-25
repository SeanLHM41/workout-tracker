import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApi } from '../src/api';
import { dayDate, duration, groupByExercise, join, longDate, plural, topSet } from '../src/format';
import { Account } from '../src/Shell';
import StartDialog from '../src/StartDialog';
import { c } from '../src/theme';
import { Button, Card, H1, H2, LinkBox, Page, s, Status, T, TextLink, useWide } from '../src/ui';

// An unfinished workout counts as "in progress" for this long
const RESUME_MS = 12 * 60 * 60 * 1000;

function LastWorkout({ workout }) {
  const { data, error, reload } = useApi(`/workouts/${workout.id}`);
  return (
    <>
      <View style={{ gap: 2 }}>
        <T w="d600" size={22}>{workout.name ?? 'Workout'}</T>
        <T size={14} color={c.muted}>{join(dayDate(workout.workout_date), duration(workout), plural(workout.set_count, 'set'))}</T>
      </View>
      {!data && <Status error={error} onRetry={reload} />}
      {data && (
        <View style={{ gap: 10 }}>
          {groupByExercise(data.sets).map((g) => {
            const top = topSet(g.sets);
            return (
              <View key={g.id} style={s.between}>
                <T>{g.name}</T><T color={c.muted}>{g.sets.length} × {top.reps} · {Number(top.weight_kg)} kg</T>
              </View>
            );
          })}
        </View>
      )}
    </>
  );
}

export default function Today() {
  const wide = useWide();
  const router = useRouter();
  const [starting, setStarting] = useState(false);
  const workouts = useApi('/workouts');
  const bests = useApi('/exercises/personal-bests');

  const active = workouts.data?.find((w) => !w.finished_at && Date.now() - new Date(w.started_at) < RESUME_MS);
  const past = workouts.data?.filter((w) => w !== active) ?? [];
  const action = active
    ? <Button height={wide ? 48 : 60} title={`Resume ${active.name ?? 'workout'}`} onPress={() => router.push(`/log/${active.id}`)} />
    : <Button height={wide ? 48 : 60} icon="plus" title="Start workout" disabled={!workouts.data} onPress={() => setStarting(true)} />;

  return (
    <Page gap={wide ? 28 : 24}>
      <View style={wide ? [s.between, { alignItems: 'flex-end' }] : { gap: 24 }}>
        <View style={{ gap: 4 }}>
          <T size={14} color={c.muted}>{longDate(new Date())}</T>
          <H1>Ready to train?</H1>
        </View>
        {action}
      </View>

      {!workouts.data && <Status error={workouts.error} onRetry={workouts.reload} />}
      {workouts.data && past.length === 0 && <T color={c.muted}>Your finished workouts will show up here.</T>}

      {past.length > 0 && (
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 20 }}>
          <Card style={wide && { flex: 1 }}>
            <View style={s.between}><H2>Last workout</H2><TextLink href={`/history/${past[0].id}`}>View workout</TextLink></View>
            <LastWorkout workout={past[0]} />
          </Card>
          <Card style={wide && { flex: 1 }}>
            <View style={s.between}><H2>Personal bests</H2><TextLink href="/progress">See progress</TextLink></View>
            {!bests.data && <Status error={bests.error} onRetry={bests.reload} />}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {bests.data?.slice(0, 4).map((b) => (
                <LinkBox key={b.exercise_id} href={`/progress?exercise=${b.exercise_id}`}
                  style={{ flexGrow: 1, flexBasis: '45%', gap: 2, padding: 14, borderRadius: 12, backgroundColor: c.raised }}>
                  <T size={13} color={c.muted}>{b.name}</T>
                  <T w="d700" size={22}>{b.weight_kg} kg</T>
                  <T size={13} color={c.lime}>× {plural(b.reps, 'rep')}</T>
                </LinkBox>
              ))}
            </View>
          </Card>
        </View>
      )}

      {wide && past.length > 0 && (
        <View style={{ gap: 12 }}>
          <H2>Recent workouts</H2>
          <Card style={{ padding: 0, gap: 0 }}>
            {past.slice(0, 5).map((w, i) => (
              <LinkBox key={w.id} href={`/history/${w.id}`}
                style={[s.row, { gap: 20, paddingVertical: 14, paddingHorizontal: 20, borderTopWidth: i ? 1 : 0, borderColor: c.border }]}>
                <T color={c.muted} style={{ width: 90 }}>{dayDate(w.workout_date)}</T>
                <T w={600} numberOfLines={1} style={{ width: 120 }}>{w.name ?? 'Workout'}</T>
                <T color={c.muted} numberOfLines={1} style={{ flex: 1 }}>{w.exercise_names.join(', ')}</T>
                <T color={c.muted}>{join(plural(w.set_count, 'set'), duration(w))}</T>
              </LinkBox>
            ))}
          </Card>
        </View>
      )}
      {!wide && <Account />}
      {starting && <StartDialog onClose={() => setStarting(false)} />}
    </Page>
  );
}
