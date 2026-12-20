import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { formatWeight, loadOffset } from '@/data/types';
import { estimatedOneRepMax, historyFor } from '@/logic/progression';
import { detectPRs, PR_LABELS } from '@/logic/records';
import { Body, Button, Screen } from '@/ui/components';
import { ShareCard } from '@/ui/ShareCard';
import { colors, formatDay } from '@/ui/theme';

// Shown right after saving a session that set a personal record.
export default function PrScreen() {
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  const { logs, settings } = useAppData();
  const wanted = (ids ?? '').split(',').filter(Boolean);
  const prLogs = logs.filter((l) => wanted.includes(l.id));

  const done = () => {
    if (router.canDismiss()) router.dismissAll();
    else router.replace('/');
  };

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: 6, marginVertical: 8 }}>
        <Text style={{ fontSize: 44 }}>🏆</Text>
        <Text style={{ color: colors.text, fontSize: 26, fontWeight: '900' }}>
          {prLogs.length > 1 ? `${prLogs.length} new records` : 'New record'}
        </Text>
        <Body muted>Screenshot a card to share it to your story.</Body>
      </View>

      {prLogs.map((l) => {
        const ex = settings.exercises.find((e) => e.id === l.exerciseId);
        const name = ex?.name ?? 'Lift';
        const off = loadOffset(ex, settings.profile);
        const history = historyFor(logs, l.exerciseId);
        const before = history.filter((h) => h.date < l.date || (h.date === l.date && h.id !== l.id));
        const kinds = detectPRs(l, before, off);
        const e1 = estimatedOneRepMax(l.topSet, off);
        const prevBest = before.length ? Math.max(...before.map((h) => estimatedOneRepMax(h.topSet, off))) : e1;
        const first = before[0];
        const lines = [
          ...kinds.map((k) => PR_LABELS[k]),
          `Est. 1RM ${Math.round(e1)} lb${e1 > prevBest ? ` (+${Math.round(e1 - prevBest)})` : ''}`,
        ];
        if (first) lines.push(`+${Math.round(e1 - estimatedOneRepMax(first.topSet, off))} lb since ${formatDay(first.date)}`);
        return (
          <ShareCard
            key={l.id}
            kicker="NEW PR"
            liftName={name}
            big={`${formatWeight(l.topSet.weight, ex)} × ${l.topSet.reps}`}
            lines={lines}
            series={history.slice(-12).map((h) => estimatedOneRepMax(h.topSet, off))}
            date={formatDay(l.date)}
          />
        );
      })}

      <Button title="Done" onPress={done} />
    </Screen>
  );
}
