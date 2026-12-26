import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { setActive } from './active';
import { api, useApi } from './api';
import { duration, join, lastWeek, plural, today } from './format';
import { handOff } from './handoff';
import { canRepeat, useRepeat } from './repeat';
import { accentFor, c, mix, surface } from './theme';
import { DateTile } from './WorkoutRow';
import { Button, Dialog, ErrorText, H2, Icon, Input, T } from './ui';

// The latest workout of each name, starting with the one you did on this day last week
const latest = (workouts) => {
  const names = new Set();
  const list = workouts.filter((w) => {
    const key = (w.name ?? '').toLowerCase();
    if (!canRepeat(w) || names.has(key)) return false;
    names.add(key);
    return true;
  });
  const weekly = list.find((w) => w.workout_date === lastWeek());
  return (weekly ? [weekly, ...list.filter((w) => w !== weekly)] : list).slice(0, 3);
};

function RepeatRow({ w, disabled, onPress }) {
  const accent = accentFor(w.name);
  const name = w.name ?? 'Workout';
  return (
    <Pressable role="button" aria-label={`Repeat ${name}`} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [surface, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 9, borderRadius: 16, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }]}>
      <DateTile date={w.workout_date} accent={accent} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <T w="d600" size={15} numberOfLines={1}>{name}</T>
        <T size={12} color={c.muted} numberOfLines={1}>{w.exercise_names.join(', ')}</T>
        <T size={12} w={500} color={accent}>{w.workout_date === lastWeek() ? 'Same day last week' : join(plural(w.set_count, 'set'), duration(w))}</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 12, borderRadius: 11, backgroundColor: mix(accent, c.raised, 0.18) }}>
        <Icon name="repeat" size={16} color={accent} /><T size={13} w={600} color={accent}>Repeat</T>
      </View>
    </Pressable>
  );
}

export default function StartDialog({ onClose }) {
  const router = useRouter();
  const path = usePathname();
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);
  const { data: workouts } = useApi('/workouts'); // if this fails you can still start a new one
  const { repeat, busy: repeating, error: repeatError } = useRepeat(onClose);
  const busy = starting || repeating;
  const past = latest(workouts ?? []);

  // Get the exercises while you're choosing a name, so the next screen opens straight away
  const exercises = useRef(null);
  useEffect(() => { exercises.current = api('/exercises').catch(() => null); }, []);

  const start = async (chosen) => {
    setStarting(true);
    try {
      const [workout, list] = await Promise.all([
        api('/workouts', { method: 'POST', body: { name: chosen, workout_date: today() } }),
        exercises.current,
      ]);
      if (list) handOff(workout, list); // if that failed, the log screen loads them itself
      setActive(workout.id);
      onClose();
      // The Workout page would only send you back here, so it's left out of the back button's history
      (path === '/workout' ? router.replace : router.push)(`/log/${workout.id}`);
    } catch (err) {
      setError(err.message);
      setStarting(false);
    }
  };

  const older = () => {
    onClose();
    router.push('/history');
  };

  return (
    <Dialog title="Start workout" onClose={onClose}>
      <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
        {past.length > 0 && (
          <View style={{ gap: 8, paddingBottom: 16, borderBottomWidth: 1, borderColor: c.border }}>
            <View style={{ gap: 2, paddingBottom: 2 }}>
              <H2>Repeat your last one</H2>
              <T size={12} color={c.muted}>Weights, reps and rest times come with it</T>
            </View>
            {past.map((w) => <RepeatRow key={w.id} w={w} disabled={busy} onPress={() => repeat(w.id)} />)}
            <ErrorText>{repeatError}</ErrorText>
            <Button kind="soft" icon="clock" title="Pick an older workout" disabled={busy} onPress={older} />
          </View>
        )}
        <H2>{past.length > 0 ? 'Or start a new workout' : 'Start a new workout'}</H2>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {['Push day', 'Pull day', 'Leg day'].map((n) => (
            <Button key={n} kind="soft" title={n} disabled={busy} onPress={() => start(n)} style={{ flex: 1, paddingHorizontal: 6 }} />
          ))}
        </View>
        <T size={13} w={500}>Or name it yourself</T>
        <Input aria-label="Workout name" placeholder="Upper body" maxLength={50} value={name}
          onChangeText={setName} onSubmitEditing={() => name.trim() && !busy && start(name)} />
        <ErrorText>{error}</ErrorText>
        <Button title="Start" disabled={busy || !name.trim()} onPress={() => start(name)} />
      </ScrollView>
    </Dialog>
  );
}
