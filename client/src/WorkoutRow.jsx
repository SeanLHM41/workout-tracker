import { View } from 'react-native';
import { dayName, duration, join, plural, toDate } from './format';
import { accentFor, c, gradient, mix, surface } from './theme';
import { H2, Icon, LinkBox, T } from './ui';

// A date in the workout's colour
export const DateTile = ({ date, accent }) => (
  <View style={[{ width: 44, height: 48, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
    gradient(`linear-gradient(180deg, ${mix(accent, '#ffffff', 0.84)}, ${accent})`, accent)]}>
    <T size={11} w={600} color={c.onLime}>{dayName(date)}</T>
    <T w="d700" size={18} color={c.onLime} style={{ lineHeight: 20 }}>{toDate(date).getDate()}</T>
  </View>
);

// One workout in a list, with its date in the workout's colour
export default function WorkoutRow({ w, selected }) {
  const accent = accentFor(w.name);
  return (
    <LinkBox href={`/history/${w.id}`} aria-current={selected ? 'true' : undefined}
      style={{ ...surface, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 16, borderWidth: 1.5, borderColor: selected ? c.lime : 'transparent' }}>
      <DateTile date={w.workout_date} accent={accent} />
      <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
        <H2 numberOfLines={1}>{w.name ?? 'Workout'}</H2>
        {w.exercise_names.length > 0 && <T size={12} color={c.muted} numberOfLines={1}>{w.exercise_names.join(', ')}</T>}
        <T size={12} w={500} color={accent}>
          {join(plural(w.set_count, 'set'), duration(w) ?? 'not finished', w.comment_count > 0 && plural(w.comment_count, 'note'))}
        </T>
      </View>
      <Icon name="right" size={18} color={c.muted} />
    </LinkBox>
  );
}
