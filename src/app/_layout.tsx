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

const sheet = {
  presentation: 'formSheet',
  sheetGrabberVisible: true,
  sheetCornerRadius: 40,
  contentStyle: { backgroundColor: PAPER },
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
              <Stack.Screen name="shift/[day]" />
              <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: '#0E0E0E' } }} />
              <Stack.Screen name="paywall" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom', contentStyle: { backgroundColor: '#FFE27A' } }} />
              <Stack.Screen name="edit-day" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
              <Stack.Screen name="swap" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
              <Stack.Screen name="note" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
              <Stack.Screen name="widget" options={{ ...sheet, sheetAllowedDetents: 'fitToContents' }} />
              <Stack.Screen name="holidays" options={{ ...sheet, sheetAllowedDetents: [0.9] }} />
              <Stack.Screen name="profile" options={{ ...sheet, sheetAllowedDetents: [0.9] }} />
            </Stack>
            <Confetti />
            <Toast />
          </View>
        </SafeAreaListener>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
