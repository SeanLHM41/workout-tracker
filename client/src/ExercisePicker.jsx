import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { api } from './api';
import { setsText, topSet } from './format';
import { c } from './theme';
import { Button, Card, Dialog, ErrorText, H2, Icon, Input, s, T } from './ui';

const CATEGORIES = ['Push', 'Pull', 'Legs', 'Core'];

const Chips = ({ options, value, onChange }) => (
  <View style={[s.row, { gap: 8, flexWrap: 'wrap' }]}>
    {options.map((o) => (
      <Pressable key={o} role="button" aria-pressed={value === o} onPress={() => onChange(o)}
        style={{ height: 36, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 18, borderWidth: 1,
          borderColor: value === o ? c.lime : c.border, backgroundColor: value === o ? c.lime : c.card }}>
        <T size={14} w={value === o ? 600 : 500} color={value === o ? c.onLime : c.text}>{o}</T>
      </Pressable>
    ))}
  </View>
);

const List = ({ items, onPick }) => (
  <Card style={{ padding: 0, gap: 0 }}>
    {items.map((e, i) => (
      <Pressable key={e.id} role="button" onPress={() => onPick(e)}
        style={[s.between, { paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderColor: c.border }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={16} w={500}>{e.name}</T>
          <T size={13} color={c.muted}>
            {[e.category, e.last_sets?.length ? `last ${setsText([topSet(e.last_sets)])}` : 'not done yet'].filter(Boolean).join(' · ')}
          </T>
        </View>
        <Icon name="plus" size={22} color={c.lime} stroke={2.2} />
      </Pressable>
    ))}
  </Card>
);

export default function ExercisePicker({ title, exercises, allowCreate, onPick, onClose }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [newCategory, setNewCategory] = useState('Push');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const shown = exercises.filter(
    (e) => (category === 'All' || e.category === category) && e.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const recent = shown.filter((e) => e.last_date).sort((a, b) => b.last_date.localeCompare(a.last_date)).slice(0, 3);
  const others = shown.filter((e) => !recent.includes(e));

  const create = async () => {
    setBusy(true);
    try {
      const made = await api('/exercises', { method: 'POST', body: { name, category: newCategory } });
      onPick({ ...made, last_date: null, last_sets: [] });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  if (creating) {
    return (
      <Dialog title="New exercise" onClose={() => setCreating(false)}>
        <Input autoFocus aria-label="Exercise name" placeholder="Exercise name" maxLength={50} value={name} onChangeText={setName} />
        <Chips options={CATEGORIES} value={newCategory} onChange={setNewCategory} />
        <ErrorText>{error}</ErrorText>
        <Button height={52} title="Create and add" disabled={busy || !name.trim()} onPress={create} />
      </Dialog>
    );
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <View style={{ justifyContent: 'center' }}>
        <Input aria-label="Search exercises" placeholder="Search exercises" value={search} onChangeText={setSearch}
          style={{ paddingLeft: 42, backgroundColor: c.card }} />
        <View style={{ position: 'absolute', left: 14, pointerEvents: 'none' }}><Icon name="search" size={18} color={c.muted} /></View>
      </View>
      <Chips options={['All', ...CATEGORIES]} value={category} onChange={setCategory} />
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled">
        {recent.length > 0 && <><H2 size={13}>RECENT</H2><List items={recent} onPick={onPick} /></>}
        {others.length > 0 && <><H2 size={13}>{recent.length ? 'OTHER EXERCISES' : 'ALL EXERCISES'}</H2><List items={others} onPick={onPick} /></>}
        {shown.length === 0 && <T color={c.muted}>No exercises match.</T>}
      </ScrollView>
      {allowCreate && <Button kind="dashed" height={52} icon="plus" title="Create custom exercise" onPress={() => { setName(search.trim()); setCreating(true); }} />}
    </Dialog>
  );
}
