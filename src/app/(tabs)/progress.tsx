import { ActivityIndicator, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { estimatedOneRepMax, historyFor, isStalled } from '@/logic/progression';
import { Body, Card, Pill, Screen, styles } from '@/ui/components';
import { colors, formatDay } from '@/ui/theme';

const BARS = 10;
const CHART_HEIGHT = 90;

// One card per exercise: latest top set, best estimated 1RM, a small trend
// chart of the last sessions, and a badge if progress has stalled.
export default function ProgressScreen() {
  const { loading, logs, settings } = useAppData();
  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  return (
    <Screen>
      <Body muted>
        Bars show estimated one-rep max (e1RM) for each session, so a top set of 225 × 5 and 235 × 3 can be compared fairly.
      </Body>
      {settings.exercises.map((ex) => {
        const history = historyFor(logs, ex.id);
        const last = history[history.length - 1];
        const recent = history.slice(-BARS);
        const values = recent.map((l) => estimatedOneRepMax(l.topSet));
        const best = history.length ? Math.max(...history.map((l) => estimatedOneRepMax(l.topSet))) : 0;
        const min = values.length ? Math.min(...values) * 0.97 : 0;
        const max = values.length ? Math.max(...values) : 1;
        const stalled = isStalled(history);

        return (
          <Card key={ex.id}>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>{ex.name}</Text>
              {history.length >= 5 && (
                <Pill text={stalled ? 'Stalled' : 'Progressing'} tone={stalled ? 'warn' : 'good'} />
              )}
            </View>
            {last ? (
              <>
                <Body>
                  Last top set {last.topSet.weight} × {last.topSet.reps} on {formatDay(last.date)}
                </Body>
                <Body muted>Best e1RM {Math.round(best)} lb · {history.length} sessions</Body>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: CHART_HEIGHT, gap: 6, marginTop: 6 }}>
                  {values.map((v, i) => {
                    const h = max === min ? CHART_HEIGHT : 12 + ((v - min) / (max - min)) * (CHART_HEIGHT - 12);
                    const isLast = i === values.length - 1;
                    return (
                      <View
                        key={recent[i].id}
                        style={{
                          flex: 1,
                          height: h,
                          borderRadius: 4,
                          backgroundColor: isLast ? colors.accent : '#BFD0F8',
                        }}
                      />
                    );
                  })}
                </View>
                {stalled && (
                  <Body muted>
                    No new best in the last 3 sessions. Consider a lighter week, or switching rep ranges for a few weeks.
                  </Body>
                )}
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
