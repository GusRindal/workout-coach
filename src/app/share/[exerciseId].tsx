import { useLocalSearchParams } from 'expo-router';
import { useAppData } from '@/data/AppData';
import { estimatedOneRepMax, historyFor } from '@/logic/progression';
import { Body, Screen } from '@/ui/components';
import { ShareCard } from '@/ui/ShareCard';
import { formatDay } from '@/ui/theme';

// A progress card for one lift: where it started, where it is, and the trend.
export default function ShareProgress() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId: string }>();
  const { logs, settings } = useAppData();
  const ex = settings.exercises.find((e) => e.id === exerciseId);
  const history = historyFor(logs, exerciseId);
  if (!ex || history.length === 0) {
    return (
      <Screen>
        <Body muted>Nothing to share for this lift yet.</Body>
      </Screen>
    );
  }
  const first = history[0];
  const last = history[history.length - 1];
  const best = history.reduce((a, b) => (estimatedOneRepMax(b.topSet) > estimatedOneRepMax(a.topSet) ? b : a));
  const gain = Math.round(estimatedOneRepMax(last.topSet) - estimatedOneRepMax(first.topSet));
  const weeks = Math.max(1, Math.round((new Date(last.date).getTime() - new Date(first.date).getTime()) / (7 * 86400000)));

  return (
    <Screen>
      <Body muted>Screenshot the card to share it to your story.</Body>
      <ShareCard
        kicker={`${weeks} WEEKS`}
        liftName={ex.name}
        big={`${gain >= 0 ? '+' : ''}${gain} lb`}
        lines={[
          'Estimated 1RM change',
          `Then ${first.topSet.weight} × ${first.topSet.reps}`,
          `Now ${last.topSet.weight} × ${last.topSet.reps}`,
          `Best ${best.topSet.weight} × ${best.topSet.reps}`,
        ]}
        series={history.slice(-16).map((h) => estimatedOneRepMax(h.topSet))}
        date={formatDay(last.date)}
      />
    </Screen>
  );
}
