import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useApi } from '../src/api';
import { dayDate, duration, groupByExercise, join, longDate, plural, thisWeek, today, topSet } from '../src/format';
import { Account } from '../src/Shell';
import StartDialog from '../src/StartDialog';
import { accentFor, c } from '../src/theme';
import { Button, Card, H1, H2, Icon, LinkBox, Page, s, Status, T, TextLink, useWide } from '../src/ui';

// An unfinished workout counts as "in progress" for this long
const RESUME_MS = 12 * 60 * 60 * 1000;

function LastWorkout({ workout }) {
  const { data, error, reload } = useApi(`/workouts/${workout.id}`);
  return (
    <>
      <View style={{ gap: 2 }}>
        <T w="d600" size={22} color={accentFor(workout.name)}>{workout.name ?? 'Workout'}</T>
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

// The big button at the top on phones
const Hero = ({ title, note, icon, ...props }) => (
  <Pressable role="button" aria-label={title} {...props}
    style={({ pressed }) => ({ minHeight: 132, padding: 20, borderRadius: 24, overflow: 'hidden', justifyContent: 'flex-end', gap: 4,
      backgroundColor: c.lime, opacity: props.disabled ? 0.6 : pressed ? 0.85 : 1 })}>
    <View style={{ position: 'absolute', right: -18, top: -22, opacity: 0.13, transform: [{ rotate: '-20deg' }] }}>
      <Icon name="dumbbell" size={170} color={c.onLime} />
    </View>
    <View style={s.between}>
      <View style={{ flex: 1, gap: 2 }}>
        <T w="d700" size={26} color={c.onLime}>{title}</T>
        <T size={14} w={500} color={c.onLime}>{note}</T>
      </View>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.onLime, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={24} color={c.lime} stroke={2.4} />
      </View>
    </View>
  </Pressable>
);

// A dot for each day, filled in the workout's colour if you trained
function Week({ workouts }) {
  const days = thisWeek();
  const count = workouts.filter((w) => days.includes(w.workout_date)).length;
  return (
    <Card style={{ padding: 16 }}>
      <View style={s.between}><H2 color={c.text}>This week</H2><T size={14} color={c.muted}>{plural(count, 'workout')}</T></View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {days.map((day, i) => {
          const done = workouts.find((w) => w.workout_date === day);
          const isToday = day === today();
          return (
            <View key={day} aria-label={`${dayDate(day)}${done ? ', trained' : ''}`} style={{ alignItems: 'center', gap: 6 }}>
              <T size={12} w={isToday ? 600 : 400} color={isToday ? c.text : c.muted}>{'MTWTFSS'[i]}</T>
              <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5,
                borderColor: done ? accentFor(done.name) : isToday ? c.lime : c.border, backgroundColor: done ? accentFor(done.name) : 'transparent' }}>
                {done ? <Icon name="check" size={16} color={c.onLime} stroke={3} />
                  : <T size={13} color={isToday ? c.text : c.faint}>{Number(day.slice(8))}</T>}
              </View>
            </View>
          );
        })}
      </View>
    </Card>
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
  const resume = () => router.push(`/log/${active.id}`);
  const hero = active
    ? <Hero icon="right" title={`Resume ${active.name ?? 'workout'}`} note={`${plural(active.set_count, 'set')} done so far`} onPress={resume} />
    : <Hero icon="plus" title="Start workout" disabled={!workouts.data} onPress={() => setStarting(true)}
        note={past[0] ? `Last time: ${join(past[0].name ?? 'Workout', dayDate(past[0].workout_date))}` : 'Log your first one'} />;
  const action = active
    ? <Button height={48} title={`Resume ${active.name ?? 'workout'}`} onPress={resume} />
    : <Button height={48} icon="plus" title="Start workout" disabled={!workouts.data} onPress={() => setStarting(true)} />;

  return (
    <Page gap={wide ? 28 : 24}>
      <View style={wide ? [s.between, { alignItems: 'flex-end' }] : { gap: 24 }}>
        <View style={{ gap: 4 }}>
          <T size={14} color={c.muted}>{longDate(new Date())}</T>
          <H1>Ready to train?</H1>
        </View>
        {wide ? action : hero}
      </View>

      {!workouts.data && <Status error={workouts.error} onRetry={workouts.reload} />}
      {workouts.data?.length > 0 && <Week workouts={workouts.data} />}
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
