import { Pressable, View } from 'react-native';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useActive } from './active';
import { useAuth } from './auth';
import { c, gradient, surface } from './theme';
import { rest } from './format';
import { useTimer } from './timer';
import { Icon, LinkBox, s, T, useWide } from './ui';

// Editing an older workout (/log/...) counts as History
const isActive = (path, active) => path === '/workout' || (path.startsWith('/log/') && (active === undefined || path === `/log/${active}`));

const TODAY = { href: '/', label: 'Today', icon: 'home', match: (p) => p === '/' };
const WORKOUT = { href: '/workout', label: 'Workout', icon: 'dumbbell', match: isActive };
const HISTORY = { href: '/history', label: 'History', icon: 'clock', match: (p, active) => p.startsWith('/history') || (p.startsWith('/log/') && !isActive(p, active)) };
const PROGRESS = { href: '/progress', label: 'Progress', icon: 'chart', match: (p) => p === '/progress' };
const TIMER = { href: '/timer', label: 'Timer', icon: 'timer', match: (p) => p === '/timer' };

// On phones, Progress is inside History and the timer gets a tab
const SIDEBAR = [TODAY, WORKOUT, HISTORY, PROGRESS];
const PHONE = [TODAY, WORKOUT, { ...HISTORY, match: (p, active) => HISTORY.match(p, active) || PROGRESS.match(p) }, TIMER];

// The tabs to show. Workout goes straight to the one you're doing, and lights up while there is one.
const useTabs = (tabs, path) => {
  const active = useActive();
  return tabs.map((t) => ({
    ...t,
    href: t === WORKOUT && active ? `/log/${active}` : t.href,
    on: t.match(path, active),
    live: t === WORKOUT && Boolean(active),
  }));
};

// Shows the time once it's started, so you can see it from any page
function TimerLabel({ on }) {
  const { seconds, running, started } = useTimer();
  return (
    <T w={on || running ? 600 : 500} size={11} color={on ? c.onLime : running ? c.lime : c.muted} style={{ fontVariant: ['tabular-nums'] }}>
      {started ? rest(seconds) : 'Timer'}
    </T>
  );
}

export const Logo = ({ size = 36 }) => (
  <View style={{ width: size, height: size, borderRadius: size * 0.32, ...gradient('linear-gradient(180deg, #E2FB74, #C9E94A)', c.lime), alignItems: 'center', justifyContent: 'center' }}>
    <Icon name="dumbbell" size={size * 0.55} color={c.onLime} stroke={2.2} />
  </View>
);

export function Account({ style }) {
  const { user, logout } = useAuth();
  return (
    <View style={[s.between, style]}>
      <T size={13} color={c.muted} numberOfLines={1} style={{ flexShrink: 1 }}>{user.username}</T>
      <Pressable role="button" onPress={logout} hitSlop={12}><T size={13} w={500} color={c.lime}>Log out</T></Pressable>
    </View>
  );
}

// Sidebar on wide screens, bottom tabs on phones
export default function Shell({ children }) {
  const path = usePathname();
  const wide = useWide();
  const insets = useSafeAreaInsets();
  const frame = { flex: 1, backgroundColor: c.bg, paddingTop: insets.top };

  // The screen stays in the same spot in every layout, so resizing or rotating
  // doesn't rebuild it and lose what you've typed.
  return (
    <View style={[frame, wide && { flexDirection: 'row' }]}>
      {wide && <Sidebar path={path} />}
      <View key="screen" role="main" style={{ flex: 1, minWidth: 0 }}>{children}</View>
      {!wide && <Tabs path={path} bottom={insets.bottom} />}
    </View>
  );
}

const Sidebar = ({ path }) => {
  const tabs = useTabs(SIDEBAR, path);
  return (
    <View style={{ width: 220, paddingVertical: 24, paddingHorizontal: 16, gap: 28, backgroundColor: c.side }}>
      <View style={[s.row, { gap: 10, paddingHorizontal: 8 }]}>
        <Logo /><T w="d600" size={16}>Workout log</T>
      </View>
      <View role="navigation" aria-label="Main" style={{ gap: 4 }}>
        {tabs.map(({ on, live, ...t }) => {
          const color = on ? c.onLime : live ? c.lime : c.muted;
          return (
            <LinkBox key={t.label} href={t.href} aria-current={on ? 'page' : undefined}
              style={[s.row, { gap: 10, height: 42, paddingHorizontal: 12, borderRadius: 12 }, on && { backgroundColor: c.lime }]}>
              <Icon name={t.icon} color={color} />
              <T w={on ? 600 : 500} color={color}>{t.label}</T>
            </LinkBox>
          );
        })}
      </View>
      <Account style={{ marginTop: 'auto', paddingHorizontal: 8 }} />
    </View>
  );
};

const Tabs = ({ path, bottom }) => {
  const tabs = useTabs(PHONE, path);
  return (
    <View role="navigation" aria-label="Main"
      style={{ ...surface, flexDirection: 'row', gap: 4, marginTop: 6, marginHorizontal: 14, marginBottom: Math.max(12, bottom), padding: 4, borderRadius: 19 }}>
      {tabs.map(({ on, live, ...t }) => {
        const color = on ? c.onLime : live ? c.lime : c.muted;
        return (
          <LinkBox key={t.label} href={t.href} aria-current={on ? 'page' : undefined}
            style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ width: 62, height: 48, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 15, backgroundColor: on ? c.lime : 'transparent' }}>
              <Icon name={t.icon} size={19} color={color} />
              {t.href === '/timer' ? <TimerLabel on={on} />
                : <T w={on ? 600 : 500} size={11} color={color}>{t.label}</T>}
            </View>
          </LinkBox>
        );
      })}
    </View>
  );
};
