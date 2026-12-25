import { useEffect, useState } from 'react';
import {
  Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { Link } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { c, font, WIDE } from './theme';

export const useWide = () => useWindowDimensions().width >= WIDE;

export function T({ size = 15, w = 400, color = c.text, style, ...props }) {
  return <Text {...props} style={[{ fontFamily: font[w], fontSize: size, color }, style]} />;
}

export function H1({ children, size }) {
  const wide = useWide();
  return (
    <T role="heading" aria-level={1} w="d700" size={size ?? (wide ? 34 : 30)} style={{ letterSpacing: -0.5 }}>
      {children}
    </T>
  );
}

export const H2 = (props) => <T role="heading" aria-level={2} w={600} color={c.muted} {...props} />;

const PATHS = {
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
      {name === 'search' && <Circle cx="11" cy="11" r="7" />}
      <Path d={PATHS[name]} />
    </Svg>
  );
}

// The faint dumbbell behind the coloured cards
export const Watermark = () => (
  <View style={{ position: 'absolute', right: -18, top: -22, opacity: 0.13, pointerEvents: 'none', transform: [{ rotate: '-20deg' }] }}>
    <Icon name="dumbbell" size={170} color={c.onLime} />
  </View>
);

export const Card = ({ style, ...props }) => <View {...props} style={[s.card, style]} />;

// A pressable area that is a real link on the web
export function LinkBox({ href, style, children, ...props }) {
  return (
    <Link href={href} asChild>
      <Pressable {...props} style={StyleSheet.flatten(style)}>{children}</Pressable>
    </Link>
  );
}

export const TextLink = ({ href, children, size = 14 }) => (
  <Link href={href} style={{ fontFamily: font[400], fontSize: size, color: c.lime }}>{children}</Link>
);

// kind: primary (lime), danger, outline, soft, dashed
export function Button({ title, icon, kind = 'primary', height = 44, disabled, style, ...props }) {
  const color = { primary: c.onLime, danger: c.onLime, outline: c.text, soft: c.text, dashed: c.lime }[kind];
  return (
    <Pressable role="button" disabled={disabled} {...props}
      style={({ pressed }) => [s.button, s[kind], { height, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}>
      {icon && <Icon name={icon} size={18} color={color} stroke={2.4} />}
      <T w={['primary', 'danger', 'dashed'].includes(kind) ? 600 : 500} color={color}>{title}</T>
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

// footer stays at the bottom of the screen while the page scrolls
export function Page({ children, footer, gap = 24 }) {
  const wide = useWide();
  const page = (
    <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
      contentContainerStyle={wide ? { paddingVertical: 40, paddingHorizontal: 32 } : { paddingTop: 28, paddingHorizontal: 20, paddingBottom: 24 }}>
      <View style={{ width: '100%', maxWidth: 1040, alignSelf: 'center', gap }}>{children}</View>
    </ScrollView>
  );
  return <View style={{ flex: 1 }}>{page}{footer}</View>;
}

// Full screen on phones, a centred card on wider screens
export function Dialog({ title, onClose, children }) {
  const wide = useWide();
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={[s.backdrop, wide && { padding: 32 }]}>
        <View aria-label={title}
          style={[s.dialog, wide ? s.dialogWide : { flex: 1, paddingTop: 20 + insets.top, paddingBottom: 20 + insets.bottom }]}>
          <View style={s.between}>
            <T role="heading" aria-level={1} w="d700" size={24}>{title}</T>
            <Pressable role="button" aria-label="Close" onPress={onClose} style={s.close}><Icon name="close" /></Pressable>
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
          <T w="d600" size={19} style={{ lineHeight: 26 }}>{question.message}</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button kind="soft" height={48} title="Cancel" style={{ flex: 1 }} onPress={() => answer(false)} />
            <Button kind={question.action === 'Delete' ? 'danger' : 'primary'} height={48} title={question.action} style={{ flex: 1 }} onPress={() => answer(true)} />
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
  card: { backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderRadius: 16, padding: 20, gap: 14 },
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18, borderRadius: 12 },
  primary: { backgroundColor: c.lime },
  danger: { backgroundColor: c.error },
  outline: { borderWidth: 1, borderColor: c.border },
  soft: { backgroundColor: c.raised },
  dashed: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.strong, borderRadius: 14 },
  input: {
    height: 48, minWidth: 0, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: c.border,
    backgroundColor: c.raised, color: c.text, fontFamily: font[400], fontSize: 16,
  },
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.6)' },
  dialog: { width: '100%', padding: 20, gap: 16, backgroundColor: c.bg },
  dialogWide: { maxWidth: 480, maxHeight: '100%', padding: 24, borderRadius: 20, borderWidth: 1, borderColor: c.border },
  iconButton: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  confirm: { width: '100%', maxWidth: 380, padding: 22, gap: 22, borderRadius: 22, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
  close: { width: 44, height: 44, borderRadius: 12, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
});
