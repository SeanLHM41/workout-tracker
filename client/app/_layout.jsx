import { Slot } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { AuthProvider, useAuth } from '../src/auth';
import { fonts, waitForFonts } from '../src/fonts';
import Login from '../src/Login';
import Shell from '../src/Shell';
import { c } from '../src/theme';
import { ConfirmHost, Status } from '../src/ui';

// Shows the app only when logged in. The address stays the same,
// so you land on the page you asked for after logging in.
function Gate() {
  const { status, error, restore } = useAuth();
  if (status === 'in') return <Shell><Slot /></Shell>;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {status === 'out' && <Login />}
      {status === 'error' && <View style={{ padding: 32 }}><Status error={error} onRetry={restore} /></View>}
    </View>
  );
}

export default function Layout() {
  const [loaded, error] = useFonts(fonts);
  if (waitForFonts && !loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AuthProvider><Gate /></AuthProvider>
      <ConfirmHost />
    </SafeAreaProvider>
  );
}
