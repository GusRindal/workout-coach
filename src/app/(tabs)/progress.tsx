import { router } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { PHASE_LABELS } from '@/data/types';
import { estimatedOneRepMax, historyFor } from '@/logic/progression';
import { liftInsight } from '@/logic/trend';
import { Bars, Body, Button, Card, Pill, Screen, Stat, styles, Title } from '@/ui/components';
import { STATUS_PILL } from '@/ui/status';
import { colors, formatDay, space } from '@/ui/theme';

// One card per lift, judged against the user's own trend and current phase.
export default function ProgressScreen() {
  const { loading, logs, settings } = useAppData();
  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />;
  const { profile } = settings;

  return (
    <Screen>
      <Body muted>
        Each lift is compared with your own trend while {PHASE_LABELS[profile.phase].toLowerCase()}, not with anyone
        else. Bars show estimated one-rep max (e1RM) per session.
      </Body>
      {settings.exercises.map((ex) => {
        const history = historyFor(logs, ex.id);
        const last = history[history.length - 1];
        const values = history.slice(-12).map((l) => estimatedOneRepMax(l.topSet));
        const best = history.length ? Math.max(...history.map((l) => estimatedOneRepMax(l.topSet))) : 0;
        const insight = liftInsight(history, profile);
        const pill = STATUS_PILL[insight.status];

        return (
          <Card key={ex.id}>
            <View style={styles.between}>
              <Title>{ex.name}</Title>
              <Pill text={pill.text} tone={pill.tone} />
            </View>
            <Body muted>{insight.message}</Body>
            {last ? (
              <>
                <View style={[styles.row, { gap: space.xl, marginVertical: 4 }]}>
                  <Stat label="Last top set" value={`${last.topSet.weight} × ${last.topSet.reps}`} />
                  <Stat label="Best e1RM" value={`${Math.round(best)}`} unit="lb" />
                  <Stat label="Sessions" value={`${history.length}`} />
                </View>
                <Bars values={values} />
                <View style={styles.between}>
                  <Body muted>Since {formatDay(history[0].date)}</Body>
                  <Button
                    small
                    kind="secondary"
                    title="Share"
                    onPress={() => router.push({ pathname: '/share/[exerciseId]', params: { exerciseId: ex.id } })}
                  />
                </View>
              </>
            ) : (
              <Body muted>No sessions logged yet.</Body>
            )}
          </Card>
        );
      })}
    </Screen>
  );
}
