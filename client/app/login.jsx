import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Logo } from '../src/Shell';
import { c } from '../src/theme';
import { Button, Card, Input, T } from '../src/ui';

// Design only for now: the backend has no login yet, so nothing typed here is checked or sent.
export default function Login() {
  const router = useRouter();
  const [show, setShow] = useState(false);
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <Card style={{ width: '100%', maxWidth: 420, gap: 24, paddingVertical: 36, paddingHorizontal: 28, borderRadius: 20 }}>
        <View style={{ alignItems: 'center', gap: 14 }}>
          <Logo size={56} />
          <View style={{ alignItems: 'center', gap: 6 }}>
            <T role="heading" aria-level={1} w="d700" size={28}>Welcome back</T>
            <T color={c.muted}>Log in to track your sets.</T>
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <T size={14} w={500}>Username</T>
          <Input aria-label="Username" autoCapitalize="none" autoComplete="username" placeholder="Enter your username" />
        </View>
        <View style={{ gap: 8 }}>
          <T size={14} w={500}>Password</T>
          <View style={{ justifyContent: 'center' }}>
            <Input aria-label="Password" secureTextEntry={!show} autoComplete="current-password" placeholder="Enter your password" style={{ paddingRight: 64 }} />
            <Pressable role="button" aria-label={show ? 'Hide password' : 'Show password'} onPress={() => setShow(!show)}
              style={{ position: 'absolute', right: 4, height: 44, paddingHorizontal: 10, justifyContent: 'center' }}>
              <T size={13} w={500} color={c.muted}>{show ? 'Hide' : 'Show'}</T>
            </Pressable>
          </View>
        </View>
        <Button height={52} title="Log in" onPress={() => router.replace('/')} />
        <T size={13} color={c.muted} style={{ textAlign: 'center' }}>Preview: login isn't connected yet, so this button just opens the app.</T>
      </Card>
    </ScrollView>
  );
}
