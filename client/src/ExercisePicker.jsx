import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import ExerciseForm, { CATEGORIES, Chips } from './ExerciseForm';
import { setsText, topSet } from './format';
import { c, categoryAccent } from './theme';
import { Button, Card, Dialog, Icon, IconButton, Input, s, T, Tile } from './ui';

// Your own exercises get a pencil. Built-in ones can't be changed.
const List = ({ items, adding, onPick, onEdit }) => (
  <Card style={{ paddingVertical: 4, gap: 0 }}>
    {items.map((e, i) => (
      <View key={e.id} style={[s.row, { gap: 6, borderTopWidth: i ? 1 : 0, borderColor: c.border }]}>
        <Pressable role="button" onPress={() => onPick(e)} style={[s.row, { flex: 1, minWidth: 0, gap: 10, paddingVertical: 8 }]}>
          <Tile accent={categoryAccent(e.category)} />
          <View style={{ flex: 1 }}>
            <T w={600}>{e.name}</T>
            <T size={12} color={c.muted}>
              {[e.category, e.last_sets?.length ? `last ${setsText([topSet(e.last_sets)])}` : 'not done yet'].filter(Boolean).join(' · ')}
            </T>
          </View>
        </Pressable>
        {e.is_custom && <IconButton icon="edit" label={`Edit ${e.name}`} onPress={() => onEdit(e)} />}
        {/* The same as tapping the name, so screen readers skip it */}
        <Pressable aria-hidden tabIndex={-1} onPress={() => onPick(e)}
          style={{ width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: adding ? c.lime : 'transparent' }}>
          <Icon name={adding ? 'plus' : 'right'} size={18} color={adding ? c.onLime : c.muted} stroke={2.4} />
        </Pressable>
      </View>
    ))}
  </Card>
);

const Label = (props) => <T role="heading" aria-level={2} size={13} w={600} color={c.muted} {...props} />;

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
          style={{ paddingLeft: 42 }} />
        <View style={{ position: 'absolute', left: 14, pointerEvents: 'none' }}><Icon name="search" size={18} color={c.muted} /></View>
      </View>
      <Chips options={['All', ...CATEGORIES]} value={category} onChange={setCategory} />
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
        {recent.length > 0 && <><Label>Recent</Label><List adding={allowCreate} items={recent} onPick={onPick} onEdit={setEditing} /></>}
        {others.length > 0 && <><Label>{recent.length ? 'Other exercises' : 'All exercises'}</Label><List adding={allowCreate} items={others} onPick={onPick} onEdit={setEditing} /></>}
        {shown.length === 0 && <T color={c.muted}>No exercises match.</T>}
      </ScrollView>
      {allowCreate && <Button kind="add" icon="plus" title="Create custom exercise" onPress={() => setCreating(true)} />}
    </Dialog>
  );
}
