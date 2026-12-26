import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useApi } from './api';
import { useAuth } from './auth';
import { Logo } from './Shell';
import { c } from './theme';
import { Button, Card, ErrorText, glow, Input, s, T } from './ui';

const Field = ({ label, hint, children }) => (
  <View style={{ gap: 6 }}>
    <T size={13} w={500}>{label}</T>
    {children}
    {hint && <T size={12} color={c.muted}>{hint}</T>}
  </View>
);

// The login and register pages share one form
export default function Login() {
  const { login, register } = useAuth();
  const [joining, setJoining] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [invite, setInvite] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const options = useApi(joining ? '/auth/options' : null);
  const inviteRequired = joining && options.data?.inviteRequired;

  const switchPage = () => {
    setJoining(!joining);
    setPassword('');
    setAgain('');
    setError(null);
  };

  const submit = async () => {
    if (busy) return;
    if (!username.trim() || !password) return setError(joining ? 'Choose a username and password' : 'Enter your username and password');
    if (joining && password !== again) return setError("The passwords don't match");
    if (inviteRequired && !invite.trim()) return setError('Enter your invite code');
    setBusy(true);
    setError(null);
    try {
      await (joining ? register : login)(username, password, invite);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const title = joining ? 'Create account' : 'Log in';
  const autoComplete = joining ? 'new-password' : 'current-password';
  return (
    <ScrollView keyboardShouldPersistTaps="handled" style={glow(c.lime)}
      contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <View style={{ width: '100%', maxWidth: 380, gap: 20 }}>
        <View style={{ alignItems: 'center', gap: 14 }}>
          <View style={{ borderRadius: 18, boxShadow: '0px 12px 32px -10px rgba(212,242,90,0.8)' }}><Logo size={56} /></View>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <T role="heading" aria-level={1} w="d700" size={24}>{joining ? 'Create account' : 'Welcome back'}</T>
            <T color={c.muted}>{joining ? 'Start tracking your sets.' : 'Log in to track your sets.'}</T>
          </View>
        </View>
        <Card style={{ gap: 14 }}>
          <Field label="Username" hint={joining && '3 to 30 letters, numbers, dots, dashes or underscores'}>
            <Input aria-label="Username" autoCapitalize="none" autoCorrect={false} autoComplete="username" maxLength={joining ? 30 : undefined}
              placeholder={joining ? 'Choose a username' : 'Enter your username'} value={username} onChangeText={setUsername} onSubmitEditing={submit} />
          </Field>
          <Field label="Password" hint={joining && 'At least 8 characters'}>
            <View style={{ justifyContent: 'center' }}>
              <Input aria-label="Password" secureTextEntry={!show} autoCapitalize="none" autoComplete={autoComplete} style={{ paddingRight: 64 }}
                placeholder={joining ? 'Choose a password' : 'Enter your password'} value={password} onChangeText={setPassword} onSubmitEditing={submit} />
              <Pressable role="button" aria-label={show ? 'Hide password' : 'Show password'} onPress={() => setShow(!show)}
                style={{ position: 'absolute', right: 4, height: 42, paddingHorizontal: 10, justifyContent: 'center' }}>
                <T size={13} w={500} color={c.muted}>{show ? 'Hide' : 'Show'}</T>
              </Pressable>
            </View>
          </Field>
          {joining && (
            <Field label="Confirm password">
              <Input aria-label="Confirm password" secureTextEntry={!show} autoCapitalize="none" autoComplete={autoComplete}
                placeholder="Type it again" value={again} onChangeText={setAgain} onSubmitEditing={submit} />
            </Field>
          )}
          {inviteRequired && (
            <Field label="Invite code" hint="Ask the owner of this app for it">
              <Input aria-label="Invite code" autoCapitalize="none" autoCorrect={false} autoComplete="off"
                placeholder="Enter your invite code" value={invite} onChangeText={setInvite} onSubmitEditing={submit} />
            </Field>
          )}
          <ErrorText>{error}</ErrorText>
          <Button title={busy ? 'One moment…' : title} disabled={busy} onPress={submit} />
        </Card>
        <View style={[s.row, { justifyContent: 'center', gap: 6 }]}>
          <T size={13} color={c.muted}>{joining ? 'Already have an account?' : 'New here?'}</T>
          <Pressable role="button" disabled={busy} onPress={switchPage} hitSlop={12}>
            <T size={13} w={600} color={c.lime}>{joining ? 'Log in' : 'Create an account'}</T>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
