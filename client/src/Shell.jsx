import { View } from 'react-native';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c } from './theme';
import { Icon, LinkBox, s, T, TextLink, useWide } from './ui';

const TABS = [
  { href: '/', label: 'Today', icon: 'dumbbell', match: (p) => p === '/' || p.startsWith('/log/') },
  { href: '/history', label: 'History', icon: 'clock', match: (p) => p.startsWith('/history') },
  { href: '/progress', label: 'Progress', icon: 'chart', match: (p) => p.startsWith('/progress') },
];

export const Logo = ({ size = 36 }) => (
  <View style={{ width: size, height: size, borderRadius: size * 0.28, backgroundColor: c.lime, alignItems: 'center', justifyContent: 'center' }}>
    <Icon name="dumbbell" size={size * 0.55} color={c.onLime} stroke={2.2} />
  </View>
);

// Sidebar on wide screens, bottom tabs on phones
export default function Shell({ children }) {
  const path = usePathname();
  const wide = useWide();
  const insets = useSafeAreaInsets();
  const bare = path === '/login';
  const frame = { flex: 1, backgroundColor: c.bg, paddingTop: insets.top };

  // The screen stays in the same spot in every layout, so resizing or rotating
  // doesn't rebuild it and lose what you've typed.
  return (
    <View style={[frame, wide && { flexDirection: 'row' }]}>
      {wide && !bare && <Sidebar path={path} />}
      <View key="screen" role="main" style={{ flex: 1, minWidth: 0 }}>{children}</View>
      {!wide && !bare && !path.startsWith('/log/') && <Tabs path={path} bottom={insets.bottom} />}
    </View>
  );
}

const Sidebar = ({ path }) => (
  <View style={{ width: 220, paddingVertical: 24, paddingHorizontal: 16, gap: 28, backgroundColor: c.side }}>
    <View style={[s.row, { gap: 10, paddingHorizontal: 8 }]}>
      <Logo /><T w="d700" size={18}>Workout log</T>
    </View>
    <View role="navigation" aria-label="Main" style={{ gap: 4 }}>
      {TABS.map((t) => {
        const on = t.match(path);
        return (
          <LinkBox key={t.href} href={t.href} aria-current={on ? 'page' : undefined}
            style={[s.row, { gap: 10, height: 44, paddingHorizontal: 12, borderRadius: 10 }, on && { backgroundColor: c.card }]}>
            <Icon name={t.icon} color={on ? c.lime : c.muted} />
            <T w={500} color={on ? c.lime : c.muted}>{t.label}</T>
          </LinkBox>
        );
      })}
    </View>
    <View style={[s.between, { marginTop: 'auto', paddingHorizontal: 8 }]}>
      <T size={14} color={c.muted}>Signed in</T><TextLink href="/login">Log out</TextLink>
    </View>
  </View>
);

const Tabs = ({ path, bottom }) => (
  <View role="navigation" aria-label="Main"
    style={{ flexDirection: 'row', height: 66 + bottom, paddingBottom: bottom, borderTopWidth: 1, borderColor: c.border, backgroundColor: c.side }}>
    {TABS.map((t) => {
      const on = t.match(path);
      return (
        <LinkBox key={t.href} href={t.href} aria-current={on ? 'page' : undefined}
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Icon name={t.icon} size={22} color={on ? c.lime : c.muted} />
          <T w={500} size={12} color={on ? c.lime : c.muted}>{t.label}</T>
        </LinkBox>
      );
    })}
  </View>
);
