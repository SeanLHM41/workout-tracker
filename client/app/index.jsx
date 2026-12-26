import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { findActive, setActive } from '../src/active';
import { useApi } from '../src/api';
import { dayDate, duration, groupByExercise, join, lastWeek, longDate, plural, thisWeek, today, topSet, weekday } from '../src/format';
import { canRepeat, useRepeat } from '../src/repeat';
import { Account } from '../src/Shell';
import StartDialog from '../src/StartDialog';
import { accentFor, c, categoryAccent, tint } from '../src/theme';
import WorkoutRow from '../src/WorkoutRow';
import { Banner, Button, Card, ErrorText, H1, H2, Icon, LinkBox, Page, s, Status, T, TextLink, Tile, useWide } from '../src/ui';

function LastWorkout({ workout, repeating, style }) {
  const { data, error, reload } = useApi(`/workouts/${workout.id}`);
  return (
    <Card style={style}>
      <View style={[s.row, { gap: 12 }]}>
        <Tile accent={accentFor(workout.name)} />
        <View style={{ flex: 1 }}>
          <H2>{repeating ? "What you'll repeat" : workout.name ?? 'Workout'}</H2>
          <T size={12} color={c.muted}>{join(repeating && (workout.name ?? 'Workout'), dayDate(workout.workout_date), duration(workout), plural(workout.set_count, 'set'))}</T>
        </View>
        <TextLink href={`/history/${workout.id}`}>View</TextLink>
      </View>
      {!data && <Status error={error} onRetry={reload} />}
      {data && groupByExercise(data.sets).map((g) => {
        const top = topSet(g.sets);
        return (
          <View key={g.id} style={s.between}>
            <T style={{ flexShrink: 1 }}>{g.name}</T><T color={c.muted}>{g.sets.length} × {top.reps} · {Number(top.weight_kg)} kg</T>
          </View>
        );
      })}
    </Card>
  );
}

// The big button at the top on phones
const Hero = ({ title, note, icon, accent = c.lime, ...props }) => (
  <Pressable role="button" aria-label={title} {...props} style={({ pressed }) => ({ opacity: props.disabled ? 0.6 : pressed ? 0.85 : 1 })}>
    <Banner accent={accent} title={title} note={note}>
      <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: c.onLime, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={21} color={accent} stroke={2.4} />
      </View>
    </Banner>
  </Pressable>
);

// A dot for each day, filled in the workout's colour if you trained
function Week({ workouts }) {
  const days = thisWeek();
  const count = workouts.filter((w) => days.includes(w.workout_date)).length;
  return (
    <Card>
      <View style={s.between}><H2>This week</H2><T size={13} color={c.muted}>{plural(count, 'workout')}</T></View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {days.map((day, i) => {
          const done = workouts.find((w) => w.workout_date === day);
          const isToday = day === today();
          return (
            <View key={day} aria-label={`${dayDate(day)}${done ? ', trained' : ''}`}
              style={{ flex: 1, alignItems: 'center', gap: 5, paddingTop: 7, paddingBottom: 5, borderRadius: 12, backgroundColor: isToday ? c.raised : 'transparent' }}>
              <T size={11} w={isToday ? 600 : 400} color={isToday ? c.text : c.muted}>{'MTWTFSS'[i]}</T>
              <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? accentFor(done.name) : 'transparent' }}>
                {done ? <Icon name="check" size={14} color={c.onLime} stroke={3} />
                  : <T size={13} w={isToday ? 600 : 500} color={isToday ? c.text : c.muted}>{Number(day.slice(8))}</T>}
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

  const active = workouts.data && findActive(workouts.data);
  useEffect(() => {
    if (workouts.data) setActive(active?.id ?? null);
  }, [workouts.data, active]);
  const past = workouts.data?.filter((w) => w !== active) ?? [];
  // Did you train on this day last week? Then offer the same workout, unless you've done it already today.
  const weekly = !active && past.find((w) => w.workout_date === lastWeek() && canRepeat(w)
    && !past.some((x) => x.workout_date === today() && x.name === w.name));
  const { repeat, busy, error: problem } = useRepeat();
  const resume = () => router.push(`/log/${active.id}`);
  const hero = active
    ? <Hero icon="right" accent={accentFor(active.name)} title={`Resume ${active.name ?? 'workout'}`} note={`${plural(active.set_count, 'set')} done so far`} onPress={resume} />
    : weekly ? (
      <>
        <Hero icon="repeat" accent={accentFor(weekly.name)} title={`Repeat ${weekly.name ?? 'workout'}`} disabled={busy} onPress={() => repeat(weekly.id)}
          note={join(`Same as last ${weekday(weekly.workout_date)}`, plural(weekly.set_count, 'set'))} />
        <Button kind="soft" icon="plus" title="Start something else" disabled={busy} onPress={() => setStarting(true)} />
      </>
    ) : <Hero icon="plus" title="Start workout" disabled={!workouts.data} onPress={() => setStarting(true)}
        note={past[0] ? `Last time: ${join(past[0].name ?? 'Workout', dayDate(past[0].workout_date))}` : 'Log your first one'} />;
  const action = active
    ? <Button title={`Resume ${active.name ?? 'workout'}`} onPress={resume} />
    : weekly ? (
      <View style={[s.row, { gap: 10 }]}>
        <Button kind="soft" icon="plus" title="Start something else" disabled={busy} onPress={() => setStarting(true)} />
        <Button icon="repeat" title={`Repeat ${weekly.name ?? 'workout'}`} disabled={busy} onPress={() => repeat(weekly.id)} />
      </View>
    ) : <Button icon="plus" title="Start workout" disabled={!workouts.data} onPress={() => setStarting(true)} />;

  return (
    <Page gap={wide ? 18 : 12} accent={active || weekly ? accentFor((active || weekly).name) : c.lime}>
      <View style={wide ? [s.between, { alignItems: 'flex-end' }] : { gap: 12 }}>
        <View style={{ gap: 3 }}>
          <T size={13} color={c.muted}>{longDate(new Date())}</T>
          <H1>Ready to train?</H1>
        </View>
        {wide ? action : hero}
      </View>
      <ErrorText>{problem}</ErrorText>

      {!workouts.data && <Status error={workouts.error} onRetry={workouts.reload} />}
      {workouts.data?.length > 0 && <Week workouts={workouts.data} />}
      {workouts.data && past.length === 0 && <T color={c.muted}>Your finished workouts will show up here.</T>}

      {past.length > 0 && (
        <View style={wide ? { flexDirection: 'row', gap: 18, alignItems: 'flex-start' } : { gap: 12 }}>
          <LastWorkout workout={weekly || past[0]} repeating={Boolean(weekly)} style={wide && { flex: 1 }} />
          <Card style={wide && { flex: 1 }}>
            <View style={s.between}><H2>Personal bests</H2><TextLink href="/progress">See progress</TextLink></View>
            {!bests.data && <Status error={bests.error} onRetry={bests.reload} />}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {bests.data?.slice(0, 4).map((b) => {
                const accent = categoryAccent(b.category);
                return (
                  <LinkBox key={b.exercise_id} href={`/progress?exercise=${b.exercise_id}`} style={[tint(accent), { flexGrow: 1, flexBasis: '45%' }]}>
                    <T size={12} color={c.muted}>{b.name}</T>
                    <T w="d700" size={20}>{b.weight_kg} <T w="d700" size={12} color={c.muted}>kg</T></T>
                    <T size={12} color={accent}>× {plural(b.reps, 'rep')}</T>
                  </LinkBox>
                );
              })}
            </View>
          </Card>
        </View>
      )}

      {wide && past.length > 0 && (
        <View style={{ gap: 8 }}>
          <H2 style={{ paddingVertical: 4 }}>Recent workouts</H2>
          {past.slice(0, 5).map((w) => <WorkoutRow key={w.id} w={w} />)}
        </View>
      )}
      {!wide && <Account style={{ paddingHorizontal: 4 }} />}
      {starting && <StartDialog onClose={() => setStarting(false)} />}
    </Page>
  );
}
