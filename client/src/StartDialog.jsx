import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { setActive } from './active';
import { api } from './api';
import { today } from './format';
import { handOff } from './handoff';
import { accentFor, surface } from './theme';
import { Button, Dialog, ErrorText, Icon, Input, T, Tile } from './ui';

export default function StartDialog({ onClose }) {
  const router = useRouter();
  const path = usePathname();
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  // Get the exercises while you're choosing a name, so the next screen opens straight away
  const exercises = useRef(null);
  useEffect(() => { exercises.current = api('/exercises').catch(() => null); }, []);

  const start = async (chosen) => {
    setBusy(true);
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
      setBusy(false);
    }
  };

  return (
    <Dialog title="Start workout" onClose={onClose}>
      <View style={{ gap: 10 }}>
        {['Push day', 'Pull day', 'Leg day'].map((n) => (
          <Pressable key={n} role="button" disabled={busy} onPress={() => start(n)}
            style={({ pressed }) => [surface, { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 11, borderRadius: 16, opacity: busy ? 0.5 : pressed ? 0.8 : 1 }]}>
            <Tile accent={accentFor(n)} /><T w="d600" size={16} style={{ flex: 1 }}>{n}</T><Icon name="right" size={18} color={accentFor(n)} />
          </Pressable>
        ))}
      </View>
      <T size={13} w={500}>Or name it yourself</T>
      <Input aria-label="Workout name" placeholder="Upper body" maxLength={50} value={name}
        onChangeText={setName} onSubmitEditing={() => name.trim() && !busy && start(name)} />
      <ErrorText>{error}</ErrorText>
      <Button title="Start" disabled={busy || !name.trim()} onPress={() => start(name)} />
    </Dialog>
  );
}
