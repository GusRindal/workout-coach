import { useState } from 'react';
import { Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { Body, Screen, styles } from '@/ui/components';
import { dayTodo, pastDayKeys } from '@/logic/catchup';
import { DayPanel } from '@/ui/DayPanel';
import { colors } from '@/ui/theme';

// "Catch up": the past 7 days, newest first, with whatever is missing on each
// day (sleep, lifts for strength workouts) one tap away.
export default function CatchUpScreen() {
  const { recovery, workouts, logs } = useAppData();
  const [now] = useState(() => Date.now());
  const days = pastDayKeys(7, now);
  const loggedIds = new Set(logs.map((l) => l.workoutId));
  const todos = days.map((d) => dayTodo(d, recovery, workouts, loggedIds).count);
  const total = todos.reduce((a, b) => a + b, 0);
  // Days with something to do first, newest first within each group.
  const order = days.map((d, i) => ({ d, i, n: todos[i] })).sort((a, b) => (b.n > 0 ? 1 : 0) - (a.n > 0 ? 1 : 0) || a.i - b.i);

  return (
    <Screen>
      <View style={styles.between}>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: '900' }}>
          {total ? `${total} ${total === 1 ? 'thing' : 'things'} to catch up` : 'All caught up'}
        </Text>
      </View>
      <Body muted>The past 7 days. Add missing sleep, log lifts for workouts your watch recorded, or add lifts it missed.</Body>
      {order.map(({ d, i }) => (
        <DayPanel key={d} date={d} title={i === 0 ? 'Today' : i === 1 ? 'Yesterday' : undefined} />
      ))}
    </Screen>
  );
}
