import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Body, Screen } from '@/ui/components';
import { DayPanel } from '@/ui/DayPanel';
import { localDateKey } from '@/ui/theme';

// "Log today": today's sleep and lifts in one place.
export default function DayScreen() {
  const { date } = useLocalSearchParams<{ date?: string }>();
  const [today] = useState(() => localDateKey(new Date().toISOString()));
  const d = date ?? today;
  return (
    <Screen>
      <DayPanel date={d} title={d === today ? 'Today' : undefined} />
      <Body muted>Sleep counts toward the day you woke up. Typing it in replaces what Apple Health has for that night.</Body>
    </Screen>
  );
}
