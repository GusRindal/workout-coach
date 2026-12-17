import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppDataProvider } from '@/data/AppData';
import { colors } from '@/ui/theme';

export default function RootLayout() {
  return (
    <AppDataProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="log" options={{ title: 'Log workout', presentation: 'modal' }} />
        <Stack.Screen name="entry/[id]" options={{ title: 'Edit entry', presentation: 'modal' }} />
      </Stack>
    </AppDataProvider>
  );
}
