import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { api } from './api';
import { today } from './format';
import { Button, Dialog, ErrorText, Input, T } from './ui';

export default function StartDialog({ onClose }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const start = async (chosen) => {
    setBusy(true);
    try {
      const workout = await api('/workouts', { method: 'POST', body: { name: chosen, workout_date: today() } });
      onClose();
      router.push(`/log/${workout.id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Dialog title="Start workout" onClose={onClose}>
      <View style={{ gap: 10 }}>
        {['Push day', 'Pull day', 'Leg day'].map((n) => (
          <Button key={n} kind="soft" height={52} title={n} disabled={busy} onPress={() => start(n)} />
        ))}
      </View>
      <T size={14} w={500}>Or name it yourself</T>
      <Input aria-label="Workout name" placeholder="Upper body" maxLength={50} value={name}
        onChangeText={setName} onSubmitEditing={() => name.trim() && !busy && start(name)} />
      <ErrorText>{error}</ErrorText>
      <Button height={52} title="Start" disabled={busy || !name.trim()} onPress={() => start(name)} />
    </Dialog>
  );
}
