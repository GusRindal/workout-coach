import { useLocalSearchParams } from 'expo-router';
import { useAppData } from '@/data/AppData';
import { formatWeight, loadOffset } from '@/data/types';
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
  const off = loadOffset(ex, settings.profile);
  const f = (w: number) => formatWeight(w, ex);
  const first = history[0];
  const last = history[history.length - 1];
  const best = history.reduce((a, b) => (estimatedOneRepMax(b.topSet, off) > estimatedOneRepMax(a.topSet, off) ? b : a));
  const gain = Math.round(estimatedOneRepMax(last.topSet, off) - estimatedOneRepMax(first.topSet, off));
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
          `Then ${f(first.topSet.weight)} × ${first.topSet.reps}`,
          `Now ${f(last.topSet.weight)} × ${last.topSet.reps}`,
          `Best ${f(best.topSet.weight)} × ${best.topSet.reps}`,
        ]}
        series={history.slice(-16).map((h) => estimatedOneRepMax(h.topSet, off))}
        date={formatDay(last.date)}
      />
    </Screen>
  );
}
