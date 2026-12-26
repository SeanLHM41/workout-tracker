import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApi } from './api';
import { monthYear, plural } from './format';
import { c } from './theme';
import { Card, H1, Icon, LinkBox, Page, s, Status, T, useWide } from './ui';
import LookBack from './LookBack';
import WorkoutDetail from './WorkoutDetail';
import WorkoutRow from './WorkoutRow';

// Wide: list and details side by side. Phone: the list, or one workout.
export default function HistoryScreen({ id }) {
  const wide = useWide();
  const router = useRouter();
  const { data: workouts, error, reload } = useApi(wide || !id ? '/workouts' : null);

  const deleted = () => {
    reload();
    router.replace('/history');
  };

  if (!wide && id) {
    return (
      <Page gap={6}>
        <LinkBox href="/history" style={[s.row, { gap: 4, height: 44, alignSelf: 'flex-start' }]}>
          <Icon name="left" size={18} color={c.lime} /><T size={13} w={500} color={c.lime}>History</T>
        </LinkBox>
        <WorkoutDetail id={id} onDeleted={deleted} />
      </Page>
    );
  }

  const months = [];
  for (const w of workouts ?? []) {
    const label = monthYear(w.workout_date);
    if (months.at(-1)?.label !== label) months.push({ label, items: [] });
    months.at(-1).items.push(w);
  }
  const selected = id ?? workouts?.[0]?.id;

  return (
    <Page>
      <H1>History</H1>
      {!wide && <LookBack on="/history" />}
      {!workouts && <Status error={error} onRetry={reload} />}
      {workouts?.length === 0 && <T color={c.muted}>No workouts yet. Start one from Today.</T>}
      {workouts?.length > 0 && (
        <View style={wide && { flexDirection: 'row', gap: 18, alignItems: 'flex-start' }}>
          <View style={[{ gap: 12 }, wide && { width: 320 }]}>
            {months.map((m) => (
              <View key={m.label} style={{ gap: 8 }}>
                <T role="heading" aria-level={2} size={13} w={600} color={c.muted} style={{ paddingHorizontal: 4 }}>{m.label} · {plural(m.items.length, 'workout')}</T>
                {m.items.map((w) => <WorkoutRow key={w.id} w={w} selected={wide && String(w.id) === String(selected)} />)}
              </View>
            ))}
          </View>
          {wide && <Card style={{ flex: 1, padding: 18 }}><WorkoutDetail key={selected} id={selected} onDeleted={deleted} /></Card>}
        </View>
      )}
    </Page>
  );
}
