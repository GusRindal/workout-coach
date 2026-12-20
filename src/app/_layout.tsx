import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppDataProvider, useAppData } from '@/data/AppData';
import { NotificationRouter } from '@/system/phone';
import { Confetti } from '@/ui/components';
import { colors, shape } from '@/ui/theme';

export default function RootLayout() {
  return (
    <AppDataProvider>
      <NotificationRouter />
      <ThemedStack />
    </AppDataProvider>
  );
}

/** Inside the provider so headers and the status bar follow the theme. */
function ThemedStack() {
  const { celebration, settings } = useAppData();
  return (
    <>
      <StatusBar style={shape.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: colors.bg },
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="log" options={{ title: 'Log workout', presentation: 'modal' }} />
        <Stack.Screen name="entry/[id]" options={{ title: 'Edit entry' }} />
        <Stack.Screen name="baseline" options={{ title: 'Starting numbers', presentation: 'modal' }} />
        <Stack.Screen name="lifts" options={{ title: 'Your lifts', presentation: 'modal' }} />
        <Stack.Screen name="appearance" options={{ title: 'Appearance' }} />
        <Stack.Screen name="day" options={{ title: 'Log today', presentation: 'modal' }} />
        <Stack.Screen name="catchup" options={{ title: 'Catch up', presentation: 'modal' }} />
        <Stack.Screen name="share/week" options={{ title: 'Your week and goals', presentation: 'modal' }} />
        <Stack.Screen name="pr" options={{ title: 'New record', presentation: 'modal' }} />
        <Stack.Screen name="share/[exerciseId]" options={{ title: 'Share progress', presentation: 'modal' }} />
      </Stack>
      {settings.extras.confetti && celebration > 0 && <Confetti key={`c${celebration}`} />}
    </>
  );
}
