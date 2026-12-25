import { Slot } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk/600SemiBold';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { View } from 'react-native';
import { AuthProvider, useAuth } from '../src/auth';
import Login from '../src/Login';
import Shell from '../src/Shell';
import { c } from '../src/theme';
import { Status } from '../src/ui';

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
  const [loaded, error] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, SpaceGrotesk_600SemiBold, SpaceGrotesk_700Bold,
  });
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AuthProvider><Gate /></AuthProvider>
    </SafeAreaProvider>
  );
}
