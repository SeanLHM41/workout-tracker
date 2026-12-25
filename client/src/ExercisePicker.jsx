import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import ExerciseForm, { CATEGORIES, Chips } from './ExerciseForm';
import { setsText, topSet } from './format';
import { c } from './theme';
import { Button, Card, Dialog, H2, Icon, IconButton, Input, s, T } from './ui';

// Your own exercises get a pencil. Built-in ones can't be changed.
const List = ({ items, onPick, onEdit }) => (
  <Card style={{ padding: 0, gap: 0 }}>
    {items.map((e, i) => (
      <View key={e.id} style={[s.row, { borderTopWidth: i ? 1 : 0, borderColor: c.border }]}>
        <Pressable role="button" onPress={() => onPick(e)}
          style={[s.between, { flex: 1, minWidth: 0, paddingVertical: 14, paddingHorizontal: 16 }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <T size={16} w={500}>{e.name}</T>
            <T size={13} color={c.muted}>
              {[e.category, e.last_sets?.length ? `last ${setsText([topSet(e.last_sets)])}` : 'not done yet'].filter(Boolean).join(' · ')}
            </T>
          </View>
          <Icon name="plus" size={22} color={c.lime} stroke={2.2} />
        </Pressable>
        {e.is_custom && <IconButton icon="edit" label={`Edit ${e.name}`} onPress={() => onEdit(e)} style={{ marginRight: 6 }} />}
      </View>
    ))}
  </Card>
);

export default function ExercisePicker({ title, exercises, allowCreate, onPick, onChanged, onDeleted, onClose }) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(null);

  const shown = exercises.filter(
    (e) => (category === 'All' || e.category === category) && e.name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const recent = shown.filter((e) => e.last_date).sort((a, b) => b.last_date.localeCompare(a.last_date)).slice(0, 3);
  const others = shown.filter((e) => !recent.includes(e));

  if (creating) {
    return <ExerciseForm startName={search.trim()} onClose={() => setCreating(false)}
      onSaved={(made) => onPick({ ...made, last_date: null, last_sets: [] })} />;
  }
  if (editing) {
    const done = () => setEditing(null);
    return <ExerciseForm exercise={editing} onClose={done}
      onSaved={(changed) => { onChanged(changed); done(); }} onDeleted={(id) => { onDeleted(id); done(); }} />;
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
        {recent.length > 0 && <><H2 size={13}>RECENT</H2><List items={recent} onPick={onPick} onEdit={setEditing} /></>}
        {others.length > 0 && <><H2 size={13}>{recent.length ? 'OTHER EXERCISES' : 'ALL EXERCISES'}</H2><List items={others} onPick={onPick} onEdit={setEditing} /></>}
        {shown.length === 0 && <T color={c.muted}>No exercises match.</T>}
      </ScrollView>
      {allowCreate && <Button kind="dashed" height={52} icon="plus" title="Create custom exercise" onPress={() => setCreating(true)} />}
    </Dialog>
  );
}
