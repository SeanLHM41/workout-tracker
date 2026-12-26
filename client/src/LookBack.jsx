import { useLayoutEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { c, gradient, surface } from './theme';
import { Icon, LinkBox, s, T } from './ui';

const SIDES = [['/history', 'Workouts', 'dumbbell'], ['/progress', 'Progress', 'chart']];

// Each side is its own page, so the new page needs to know which side the highlight was on
let left = null;
const stillness = () => Platform.OS !== 'web' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const slide = (property) => (Platform.OS === 'web'
  ? { transitionProperty: property, transitionDuration: '300ms', transitionTimingFunction: 'cubic-bezier(0.3, 1.25, 0.6, 1)' } : null);

// Phones: Workouts and Progress share the History tab
export default function LookBack({ on }) {
  const [at, setAt] = useState(on);

  useLayoutEffect(() => {
    const from = left;
    left = null;
    if (!from || from.side === on || Date.now() - from.time > 500 || stillness()) return;
    // Start on the old side, then slide over once that has been drawn
    setAt(from.side);
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setAt(on)); });
    return () => cancelAnimationFrame(frame);
  }, [on]);
  // A layout effect, so it runs before the next page looks for it
  useLayoutEffect(() => () => { left = { side: on, time: Date.now() }; }, [on]);

  return (
    <View style={{ ...surface, alignSelf: 'center', width: 300, maxWidth: '100%', padding: 3, borderRadius: 14 }}>
      <View style={s.row}>
        <View aria-hidden style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: '50%', borderRadius: 11, boxShadow: '0px 3px 14px -4px rgba(212,242,90,0.65)',
          transform: [{ translateX: at === SIDES[0][0] ? '0%' : '100%' }] }, gradient('linear-gradient(180deg, #E2FB74, #C9E94A)', c.lime), slide('transform')]} />
        {SIDES.map(([href, label, icon]) => (
          <LinkBox key={href} href={href} aria-current={href === on ? 'page' : undefined} hitSlop={6}
            style={[s.row, { flex: 1, height: 38, justifyContent: 'center', gap: 7 }]}>
            <Icon name={icon} size={17} color={href === at ? c.onLime : c.muted} stroke={2.2} />
            <T size={14} w={600} color={href === at ? c.onLime : c.muted} style={slide('color')}>{label}</T>
          </LinkBox>
        ))}
      </View>
    </View>
  );
}
