import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppDataProvider } from '@/data/AppData';
import { colors } from '@/ui/theme';

export default function RootLayout() {
  return (
    <AppDataProvider>
      <StatusBar style="light" />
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
        <Stack.Screen name="pr" options={{ title: 'New record', presentation: 'modal' }} />
        <Stack.Screen name="share/[exerciseId]" options={{ title: 'Share progress', presentation: 'modal' }} />
      </Stack>
    </AppDataProvider>
  );
}
