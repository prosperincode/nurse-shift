import '@/global.css';

// Per-weight imports keep unused font files out of the bundle.
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaListener, SafeAreaProvider } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';

import { Confetti } from '@/components/confetti';
import { Toast } from '@/components/toast';
import { useHasHydrated } from '@/store/shift-store';

SplashScreen.preventAutoHideAsync();

const PAPER = '#F5F2EC';

// Sheets draw themselves (see components/sheet.tsx). Native formSheets are avoided: on Android they
// take over the window's insets listener, which shrinks the whole app and lifts the tab bar.
const sheet = {
  presentation: 'transparentModal',
  animation: 'none',
  contentStyle: { backgroundColor: 'transparent' },
} as const;

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });
  const hydrated = useHasHydrated();
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <SafeAreaListener onChange={({ insets }) => Uniwind.updateInsets(insets)}>
          <View className="flex-1 bg-paper">
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: PAPER } }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
              <Stack.Screen name="setup" />
              <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
              <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: '#0E0E0E' } }} />
              <Stack.Screen name="edit-day" options={sheet} />
              <Stack.Screen name="widget" options={sheet} />
              <Stack.Screen name="holidays" options={sheet} />
              <Stack.Screen name="profile" options={sheet} />
              <Stack.Screen name="pattern" options={sheet} />
              <Stack.Screen name="crews" options={sheet} />
              <Stack.Screen name="crew" options={sheet} />
            </Stack>
            <Confetti />
            <Toast />
          </View>
        </SafeAreaListener>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
