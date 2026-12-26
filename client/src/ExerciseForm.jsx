import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { api } from './api';
import { c, categoryAccent } from './theme';
import { Button, confirm, Dialog, ErrorText, Input, s, T } from './ui';

export const CATEGORIES = ['Push', 'Pull', 'Legs', 'Core'];

export const Chips = ({ options, value, onChange }) => (
  <View style={[s.row, { gap: 8, flexWrap: 'wrap' }]}>
    {options.map((o) => (
      <Pressable key={o} role="button" aria-pressed={value === o} onPress={() => onChange(o)}
        style={{ height: 34, paddingHorizontal: 13, justifyContent: 'center', borderRadius: 17, backgroundColor: value === o ? c.lime : c.raised }}>
        <T size={13} w={value === o ? 600 : 500} color={value === o ? c.onLime : c.text}>{o}</T>
      </Pressable>
    ))}
  </View>
);

// Creates an exercise, or edits one of your own if you pass it in
export default function ExerciseForm({ exercise, startName = '', onSaved, onDeleted, onClose }) {
  const [name, setName] = useState(exercise?.name ?? startName);
  const [category, setCategory] = useState(exercise ? exercise.category : 'Push');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async (job) => {
    setBusy(true);
    setError(null);
    try {
      await job();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const save = () => run(async () => {
    const body = { name, category };
    onSaved(exercise
      ? await api(`/exercises/${exercise.id}`, { method: 'PATCH', body })
      : await api('/exercises', { method: 'POST', body }));
  });

  const remove = async () => {
    if (!(await confirm(`Delete ${exercise.name}?`, 'Delete'))) return;
    run(async () => {
      await api(`/exercises/${exercise.id}`, { method: 'DELETE' });
      onDeleted(exercise.id);
    });
  };

  return (
    <Dialog title={exercise ? 'Edit exercise' : 'New exercise'} accent={categoryAccent(category)} onClose={onClose}>
      <Input autoFocus={!exercise} aria-label="Exercise name" placeholder="Exercise name" maxLength={50} value={name} onChangeText={setName} />
      <Chips options={CATEGORIES} value={category} onChange={setCategory} />
      <ErrorText>{error}</ErrorText>
      <Button title={exercise ? 'Save changes' : 'Create and add'} disabled={busy || !name.trim()} onPress={save} />
      {exercise && <Button kind="softDanger" icon="trash" title="Delete exercise" disabled={busy} onPress={remove} />}
    </Dialog>
  );
}
