import { router } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { recoveryStatus } from '@/logic/progression';
import { Body, Button, Card, Pill, Screen, SectionTitle, styles } from '@/ui/components';
import { colors, formatDay, formatTime } from '@/ui/theme';

// Today: recovery snapshot, strength workouts from Health that still need
// their top sets logged, and the most recent entries.
export default function TodayScreen() {
  const { loading, workouts, logs, recovery, settings } = useAppData();
  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  const loggedWorkoutIds = new Set(logs.map((l) => l.workoutId).filter(Boolean));
  const needsLogging = workouts.filter((w) => w.kind === 'strength' && !loggedWorkoutIds.has(w.id)).slice(0, 3);
  const today = recovery[recovery.length - 1];
  const rec = recoveryStatus(recovery);
  const nameOf = (id: string) => settings.exercises.find((e) => e.id === id)?.name ?? 'Removed exercise';
  const recent = [...logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  return (
    <Screen>
      <Card>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>Recovery</Text>
          <Pill text={rec.status === 'low' ? 'Take it easier' : rec.status === 'good' ? 'Good to push' : 'Unknown'} tone={rec.status === 'low' ? 'warn' : rec.status === 'good' ? 'good' : 'neutral'} />
        </View>
        {today && (
          <View style={[styles.row, { gap: 20 }]}>
            <Stat label="Sleep" value={`${today.sleepHours ?? '–'} h`} />
            <Stat label="HRV" value={`${today.hrvMs ?? '–'} ms`} />
            <Stat label="Resting HR" value={`${today.restingHr ?? '–'} bpm`} />
          </View>
        )}
        <Body muted>{rec.reason}</Body>
      </Card>

      <SectionTitle>Waiting to be logged</SectionTitle>
      {needsLogging.length === 0 ? (
        <Card>
          <Body muted>You're all caught up. New strength workouts from Apple Health will show up here.</Body>
        </Card>
      ) : (
        needsLogging.map((w) => (
          <Card key={w.id}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>{w.activityName}</Text>
            <Body muted>
              {formatDay(w.start)} at {formatTime(w.start)} · {w.durationMin} min · {w.source}
            </Body>
            <Button title="Log top sets" onPress={() => router.push({ pathname: '/log', params: { workoutId: w.id } })} />
          </Card>
        ))
      )}
      <Button title="Log without a workout" kind="secondary" onPress={() => router.push('/log')} />

      <SectionTitle>Recent entries</SectionTitle>
      <Card>
        {recent.length === 0 ? (
          <Body muted>Nothing logged yet.</Body>
        ) : (
          recent.map((l) => (
            <View key={l.id} style={[styles.row, { justifyContent: 'space-between', paddingVertical: 4 }]}>
              <Body>{nameOf(l.exerciseId)}</Body>
              <Body muted>
                {l.topSet.weight} × {l.topSet.reps} · {formatDay(l.date)}
              </Body>
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text style={{ fontSize: 12, color: colors.muted }}>{label}</Text>
      <Text style={{ fontSize: 18, fontWeight: '700', color: colors.text }}>{value}</Text>
    </View>
  );
}
