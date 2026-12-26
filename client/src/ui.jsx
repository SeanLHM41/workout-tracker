import { useEffect, useState } from 'react';
import {
  Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { Link } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { c, font, gradient, mix, surface, WIDE } from './theme';

export const useWide = () => useWindowDimensions().width >= WIDE;

export function T({ size = 14, w = 400, color = c.text, style, ...props }) {
  return <Text {...props} style={[{ fontFamily: font[w], fontSize: size, color }, style]} />;
}

export function H1({ children, size }) {
  const wide = useWide();
  return (
    <T role="heading" aria-level={1} w="d700" size={size ?? (wide ? 28 : 24)} style={{ letterSpacing: -0.5 }}>
      {children}
    </T>
  );
}

export const H2 = (props) => <T role="heading" aria-level={2} w="d600" size={15} {...props} />;

const PATHS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  dumbbell: 'M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12',
  clock: 'M12 7v5l3 2',
  chart: 'M4 19h16M6 15l4-4 3 3 5-6',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6L6 18',
  down: 'M6 9l6 6 6-6',
  up: 'M6 15l6-6 6 6',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  timer: 'M12 9.5V13l2.5 2M9.5 2h5M12 2v3',
  repeat: 'M4 11V9a3 3 0 013-3h12M16 3l3 3-3 3M20 13v2a3 3 0 01-3 3H5M8 21l-3-3 3-3',
  note: 'M5 4h14v11l-5 5H5zM14 20v-5h5',
  search: 'M20 20l-4-4',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5',
};

export function Icon({ name, size = 20, color = c.text, stroke = 2 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {name === 'clock' && <Circle cx="12" cy="12" r="9" />}
      {name === 'timer' && <Circle cx="12" cy="13" r="8" />}
      {name === 'search' && <Circle cx="11" cy="11" r="7" />}
      <Path d={PATHS[name]} />
    </Svg>
  );
}

// The faint dumbbell behind the coloured cards
export const Watermark = () => (
  <View style={{ position: 'absolute', right: -18, top: -26, opacity: 0.15, pointerEvents: 'none', transform: [{ rotate: '-20deg' }] }}>
    <Icon name="dumbbell" size={150} color={c.onLime} />
  </View>
);

// The coloured card at the top of a screen
export const Banner = ({ accent, title, note, level, children }) => (
  <View style={[s.banner, gradient(`linear-gradient(150deg, ${mix(accent, '#ffffff', 0.82)}, ${accent} 45%, ${mix(accent, '#000000', 0.82)})`, accent)]}>
    <Watermark />
    <View style={s.between}>
      <View style={{ flex: 1, gap: 2 }}>
        <T {...(level && { role: 'heading', 'aria-level': level })} w="d700" size={21} color={c.onLime}>{title}</T>
        <T size={13} w={500} color={c.onLime}>{note}</T>
      </View>
      {children}
    </View>
  </View>
);

// A small coloured square with a dumbbell
export const Tile = ({ accent }) => (
  <View style={{ width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: mix(accent, c.card, 0.18) }}>
    <Icon name="dumbbell" size={19} color={accent} />
  </View>
);

// How many sets are done, as a ring that fills up
export function Ring({ done, total }) {
  const length = 2 * Math.PI * 16;
  return (
    <View role="img" aria-label={`${done} of ${total} sets done`} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={36} height={36} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }} aria-hidden>
        <Circle cx={18} cy={18} r={16} fill="none" stroke={c.border} strokeWidth={3.5} />
        {done > 0 && <Circle cx={18} cy={18} r={16} fill="none" stroke={c.lime} strokeWidth={3.5} strokeDasharray={[(length * done) / total, length]} />}
      </Svg>
      <T w="d600" size={11}>{done}/{total}</T>
    </View>
  );
}

export const Card = ({ style, ...props }) => <View {...props} style={[s.card, style]} />;

// A pressable area that is a real link on the web
export function LinkBox({ href, style, children, ...props }) {
  return (
    <Link href={href} asChild>
      <Pressable {...props} style={StyleSheet.flatten(style)}>{children}</Pressable>
    </Link>
  );
}

export const TextLink = ({ href, children, size = 13 }) => (
  <Link href={href} style={{ fontFamily: font[500], fontSize: size, color: c.lime }}>{children}</Link>
);

// kind: primary (lime), danger, outline, soft, softDanger, add
export function Button({ title, icon, kind = 'primary', height = 44, disabled, style, ...props }) {
  const color = { primary: c.onLime, danger: c.onLime, outline: c.text, soft: c.text, softDanger: c.error, add: c.lime }[kind];
  return (
    <Pressable role="button" disabled={disabled} {...props}
      style={({ pressed }) => [s.button, s[kind], { height, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}>
      {icon && <Icon name={icon} size={18} color={color} stroke={2.4} />}
      <T w={600} color={color}>{title}</T>
    </Pressable>
  );
}

export function Input({ style, onFocus, onBlur, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput placeholderTextColor={c.faint} {...props}
      onFocus={(e) => { setFocused(true); onFocus?.(e); }}
      onBlur={(e) => { setFocused(false); onBlur?.(e); }}
      style={[s.input, Platform.OS === 'web' && { outlineStyle: 'none' }, style, focused && { borderColor: c.lime }]} />
  );
}

export const IconButton = ({ icon, label, color = c.muted, style, ...props }) => (
  <Pressable role="button" aria-label={label} {...props}
    style={({ pressed }) => [s.iconButton, { opacity: props.disabled ? 0.4 : pressed ? 0.6 : 1 }, style]}>
    <Icon name={icon} size={19} color={color} />
  </Pressable>
);

export const ErrorText = ({ children }) =>
  children ? <T role="alert" size={14} color={c.error}>{children}</T> : null;

// Shown while a screen's data is loading or failed
export function Status({ error, onRetry }) {
  if (!error) return <T color={c.muted}>Loading…</T>;
  return (
    <View style={{ gap: 12, alignItems: 'flex-start' }}>
      <ErrorText>{error}</ErrorText>
      <Button kind="soft" title="Try again" onPress={onRetry} />
    </View>
  );
}

// A soft coloured light at the top of a screen
export const glow = (accent) => gradient(`radial-gradient(420px 280px at 50% -60px, ${mix(accent, c.bg, 0.17)}, ${c.bg})`, c.bg);

// footer stays at the bottom of the screen while the page scrolls
export function Page({ children, footer, gap = 12, accent = c.lime }) {
  const wide = useWide();
  const page = (
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
      contentContainerStyle={wide ? { paddingVertical: 40, paddingHorizontal: 32 } : { paddingTop: 24, paddingHorizontal: 16, paddingBottom: 16 }}>
      <View style={{ width: '100%', maxWidth: 1040, alignSelf: 'center', gap }}>{children}</View>
    </ScrollView>
  );
  return <View style={[{ flex: 1 }, glow(accent)]}>{page}{footer}</View>;
}

// Full screen on phones, a centred card on wider screens
export function Dialog({ title, onClose, accent = c.lime, children }) {
  const wide = useWide();
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={[s.backdrop, wide && { padding: 32 }]}>
        <View aria-label={title}
          style={[s.dialog, glow(accent), wide ? s.dialogWide : { flex: 1, paddingTop: 20 + insets.top, paddingBottom: 20 + insets.bottom }]}>
          <View style={s.between}>
            <T role="heading" aria-level={1} w="d700" size={21}>{title}</T>
            <Pressable role="button" aria-label="Close" onPress={onClose} style={s.close}><Icon name="close" color={c.muted} /></Pressable>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

// Shows the questions asked by confirm() on the web. Goes in the layout, once.
let ask = () => {};
export function ConfirmHost() {
  const [question, setQuestion] = useState(null);
  useEffect(() => {
    ask = setQuestion;
    return () => { ask = () => {}; };
  }, []);
  if (!question) return null;

  const answer = (yes) => { setQuestion(null); question.resolve(yes); };
  return (
    <Modal transparent animationType="fade" onRequestClose={() => answer(false)}>
      <View style={[s.backdrop, { padding: 24 }]}>
        <Pressable aria-hidden tabIndex={-1} onPress={() => answer(false)} style={[StyleSheet.absoluteFill, { cursor: 'auto' }]} />
        <View role="alertdialog" aria-label={question.message} style={s.confirm}>
          {question.action === 'Delete' && (
            <View style={[s.iconButton, { backgroundColor: mix(c.error, c.card, 0.16) }]}><Icon name="trash" size={21} color={c.error} /></View>
          )}
          <T w="d600" size={16} style={{ lineHeight: 22, textAlign: 'center' }}>{question.message}</T>
          <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
            <Button kind="soft" title="Cancel" style={{ flex: 1 }} onPress={() => answer(false)} />
            <Button kind={question.action === 'Delete' ? 'danger' : 'primary'} title={question.action} style={{ flex: 1 }} onPress={() => answer(true)} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Resolves to true or false. Phone apps use the phone's own alert, browsers use ConfirmHost.
export const confirm = (message, action) =>
  Platform.OS === 'web'
    ? new Promise((resolve) => ask({ message, action, resolve }))
    : new Promise((resolve) =>
        Alert.alert(message, undefined, [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
          { text: action, onPress: () => resolve(true) },
        ], { cancelable: false }));

export const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  card: { ...surface, borderRadius: 18, padding: 14, gap: 10 },
  banner: { minHeight: 104, padding: 16, borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end' },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingHorizontal: 16, borderRadius: 13 },
  primary: gradient('linear-gradient(180deg, #E2FB74, #C9E94A)', c.lime),
  danger: gradient('linear-gradient(180deg, #FFAD9E, #FF8C79)', c.error),
  outline: { borderWidth: 1.5, borderColor: c.strong },
  soft: { backgroundColor: c.raised, boxShadow: surface.boxShadow },
  softDanger: { backgroundColor: c.raised, boxShadow: surface.boxShadow },
  add: { borderWidth: 1.5, borderColor: c.strong },
  input: {
    height: 44, minWidth: 0, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1.5, borderColor: 'transparent',
    backgroundColor: c.raised, color: c.text, fontFamily: font[400], fontSize: 16, // any smaller and iPhones zoom in when you tap the box
  },
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' },
  dialog: { width: '100%', padding: 16, gap: 12 },
  dialogWide: { maxWidth: 480, maxHeight: '100%', padding: 20, borderRadius: 20, borderWidth: 1, borderColor: c.border },
  iconButton: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  confirm: { ...surface, width: '100%', maxWidth: 360, padding: 16, paddingTop: 18, gap: 14, borderRadius: 20, alignItems: 'center' },
  close: { width: 44, height: 44, borderRadius: 13, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' },
});
