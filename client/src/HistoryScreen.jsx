import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApi } from './api';
import { dayDate, dayName, duration, join, monthYear, plural, toDate } from './format';
import { accentFor, c } from './theme';
import { Card, H1, H2, LinkBox, Page, s, Status, T, useWide } from './ui';
import WorkoutDetail from './WorkoutDetail';

const summary = (w) => join(plural(w.set_count, 'set'), duration(w) ?? 'not finished', w.comment_count > 0 && plural(w.comment_count, 'note'));

const WideItem = ({ w, selected }) => (
  <LinkBox href={`/history/${w.id}`} aria-current={selected ? 'true' : undefined}
    style={{ gap: 4, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1.5, backgroundColor: c.card, borderColor: selected ? c.lime : c.border }}>
    <View style={s.between}><T w={600}>{w.name ?? 'Workout'}</T><T size={13} color={c.muted}>{dayDate(w.workout_date)}</T></View>
    <T size={13} color={c.muted}>{summary(w)}</T>
  </LinkBox>
);

const PhoneItem = ({ w }) => (
  <LinkBox href={`/history/${w.id}`}
    style={{ flexDirection: 'row', gap: 14, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
    <View style={{ width: 52, height: 56, borderRadius: 12, backgroundColor: accentFor(w.name), alignItems: 'center', justifyContent: 'center' }}>
      <T size={12} w={600} color={c.onLime}>{dayName(w.workout_date)}</T><T w="d700" size={22} color={c.onLime}>{toDate(w.workout_date).getDate()}</T>
    </View>
    <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
      <T w="d600" size={17}>{w.name ?? 'Workout'}</T>
      {w.exercise_names.length > 0 && <T size={13} color={c.muted} numberOfLines={1}>{w.exercise_names.join(', ')}</T>}
      <T size={13} w={500} color={accentFor(w.name)}>{summary(w)}</T>
    </View>
  </LinkBox>
);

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
      <Page gap={12}>
        <LinkBox href="/history" style={[s.row, { gap: 4, height: 44, alignSelf: 'flex-start' }]}>
          <T w={500} color={c.lime}>‹ History</T>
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
      {!workouts && <Status error={error} onRetry={reload} />}
      {workouts?.length === 0 && <T color={c.muted}>No workouts yet. Start one from Today.</T>}
      {workouts?.length > 0 && (
        <View style={wide && { flexDirection: 'row', gap: 20, alignItems: 'flex-start' }}>
          <View style={[{ gap: 12 }, wide && { width: 300 }]}>
            {months.map((m) => (
              <View key={m.label} style={{ gap: 10 }}>
                <H2 size={13}>{m.label} · {plural(m.items.length, 'workout').toUpperCase()}</H2>
                {m.items.map((w) => wide
                  ? <WideItem key={w.id} w={w} selected={String(w.id) === String(selected)} />
                  : <PhoneItem key={w.id} w={w} />)}
              </View>
            ))}
          </View>
          {wide && <Card style={{ flex: 1, padding: 24 }}><WorkoutDetail key={selected} id={selected} onDeleted={deleted} /></Card>}
        </View>
      )}
    </Page>
  );
}
