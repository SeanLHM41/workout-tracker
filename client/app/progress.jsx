import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useApi } from '../src/api';
import Chart from '../src/Chart';
import ExercisePicker from '../src/ExercisePicker';
import LookBack from '../src/LookBack';
import { dayDate, plural, setsText, shortDate, topSet } from '../src/format';
import { c, gradient, tint } from '../src/theme';
import { Card, H1, H2, Icon, LinkBox, Page, s, Status, T, useWide } from '../src/ui';

const RANGES = { '1M': 'in the last month', '3M': 'in the last 3 months', '1Y': 'in the last year', All: 'in total' };

const Stat = ({ label, value, note, color }) => (
  <View style={[tint(c.lime), { flexGrow: 1, flexBasis: 130 }]}>
    <T size={12} color={c.muted}>{label}</T>
    <T w="d700" size={20} color={color}>{value}</T>
    <T size={12} color={c.muted}>{note}</T>
  </View>
);

function Results({ sessions, name, range }) {
  const wide = useWide();
  if (sessions.length === 0) return <T color={c.muted}>No {name} sets {range === 'All' ? 'yet' : RANGES[range]}.</T>;

  const first = sessions[0];
  const change = sessions.at(-1).top_weight_kg - first.top_weight_kg;
  const best = topSet(sessions.flatMap((x) => x.sets.map((set) => ({ ...set, date: x.workout_date }))));
  const recent = sessions.slice(-5).reverse();

  return (
    <>
      <Card style={[{ gap: 1 }, gradient('linear-gradient(150deg, #39431F, #1C1F19 75%)', c.limeSoft)]}>
        <T size={13} color={c.muted}>Best set</T>
        <T w="d700" size={28} color={c.lime}>{best.weight_kg} kg × {best.reps}</T>
        <T size={13} color={c.muted}>{dayDate(best.date)}</T>
      </Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Stat label={`Since ${shortDate(first.workout_date)}`} value={`${change > 0 ? '+' : ''}${change} kg`}
          note={`from ${first.top_weight_kg} kg`} color={change > 0 ? c.lime : c.text} />
        <Stat label="Sessions" value={sessions.length} note={RANGES[range]} />
      </View>
      <Card><H2>Top set weight (kg)</H2><Chart name={name} sessions={sessions} /></Card>
      <Card style={{ gap: 0, paddingBottom: 4 }}>
        <H2 style={{ paddingBottom: 4 }}>Recent sessions</H2>
        {recent.map((x, i) => (
          <LinkBox key={x.workout_id} href={`/history/${x.workout_id}`}
            style={[s.row, { gap: 12, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: c.border }]}>
            <T color={c.lime} style={{ width: 90 }}>{dayDate(x.workout_date)}</T>
            <T style={{ flex: 1 }}>{setsText(x.sets, '')}</T>
            {wide && <T color={c.muted}>top {x.top_weight_kg} kg</T>}
          </LinkBox>
        ))}
      </Card>
    </>
  );
}

export default function Progress() {
  const wide = useWide();
  const router = useRouter();
  const params = useLocalSearchParams();
  const [range, setRange] = useState('3M');
  const [choosing, setChoosing] = useState(false);
  const exercises = useApi('/exercises');

  // No exercise in the address: use the one trained most recently
  const trained = exercises.data?.filter((e) => e.last_date).sort((a, b) => b.last_date.localeCompare(a.last_date)) ?? [];
  const exercise = params.exercise ? exercises.data?.find((e) => String(e.id) === params.exercise) : trained[0];
  const progress = useApi(exercise ? `/exercises/${exercise.id}/progress?range=${range}` : null);

  return (
    <Page>
      <View style={[s.between, { flexWrap: 'wrap' }]}>
        <H1>Progress</H1>
        {!wide && <View style={{ width: '100%' }}><LookBack on="/progress" /></View>}
        {exercise && (
          <View style={wide ? [s.row, { gap: 12 }] : { width: '100%', gap: 12 }}>
            <Pressable role="button" aria-label={`Choose exercise, showing ${exercise.name}`} onPress={() => setChoosing(true)}
              style={[s.between, { gap: 10, height: 44, paddingHorizontal: 14, borderRadius: 13, backgroundColor: c.raised }]}>
              <T w={600}>{exercise.name}</T><Icon name="down" size={18} color={c.muted} />
            </Pressable>
            <View style={[s.row, { gap: 4, padding: 3, borderRadius: 12, backgroundColor: c.card }]}>
              {Object.keys(RANGES).map((r) => (
                <Pressable key={r} role="button" aria-pressed={r === range} onPress={() => setRange(r)}
                  style={{ flexGrow: 1, alignItems: 'center', height: 36, paddingHorizontal: 12, justifyContent: 'center', borderRadius: 9, backgroundColor: r === range ? c.strong : 'transparent' }}>
                  <T size={13} w={r === range ? 600 : 500} color={r === range ? c.text : c.muted}>{r}</T>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>

      {!exercises.data && <Status error={exercises.error} onRetry={exercises.reload} />}
      {exercises.data && !exercise && <T color={c.muted}>Log a workout and your progress will show up here.</T>}
      {exercise && !progress.data && <Status error={progress.error} onRetry={progress.reload} />}
      {progress.data && <Results sessions={progress.data.sessions} name={exercise.name} range={range} />}

      {choosing && (
        <ExercisePicker title="Choose exercise" exercises={exercises.data} onClose={() => setChoosing(false)}
          onChanged={exercises.reload} onDeleted={exercises.reload}
          onPick={(e) => { setChoosing(false); router.setParams({ exercise: String(e.id) }); }} />
      )}
    </Page>
  );
}
