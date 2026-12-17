import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { PHASE_LABELS } from '@/data/types';
import { historyFor, recoveryStatus, suggestNextTopSet } from '@/logic/progression';
import { weeklyRecap } from '@/logic/records';
import { liftInsight } from '@/logic/trend';
import { Body, Button, Card, Pill, Screen, SectionTitle, Stat, styles, Tone, Title } from '@/ui/components';
import { STATUS_PILL } from '@/ui/status';
import { colors, formatDay, formatTime, radius, space, timeAgo } from '@/ui/theme';


// Today: the "workout done" prompt, today's coaching call, the weekly recap and
// a one-line status for every lift.
export default function TodayScreen() {
  const { loading, workouts, logs, recovery, settings } = useAppData();
  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />;

  const { profile } = settings;
  const loggedWorkoutIds = new Set(logs.map((l) => l.workoutId).filter(Boolean));
  const waiting = workouts.filter((w) => w.kind === 'strength' && !loggedWorkoutIds.has(w.id)).slice(0, 3);
  const [latest, ...older] = waiting;
  const rec = recoveryStatus(recovery);
  const today = recovery[recovery.length - 1];
  const recap = weeklyRecap(logs);

  const call =
    profile.phase === 'deload'
      ? { title: 'Deload week', tone: 'info' as Tone, text: 'Go about 10% lighter than usual and leave reps in the tank.' }
      : profile.phase === 'injured'
        ? { title: 'Train around it', tone: 'info' as Tone, text: 'No targets this week. Stay pain-free.' }
        : rec.status === 'low'
          ? { title: 'Hold today', tone: 'warn' as Tone, text: `${rec.reason} Match your last top sets instead of pushing.` }
          : { title: 'Good to push', tone: 'good' as Tone, text: `${rec.reason} Go for today's targets.` };

  return (
    <Screen>
      {latest && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/log', params: { workoutId: latest.id } })}
          style={({ pressed }) => ({
            backgroundColor: colors.cardAlt,
            borderRadius: 20,
            padding: space.md,
            borderWidth: 1,
            borderColor: colors.border,
            flexDirection: 'row',
            gap: space.md,
            alignItems: 'center',
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 9,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="barbell" size={22} color={colors.onAccent} />
          </View>
          <View style={{ flex: 1, gap: 1 }}>
            <View style={styles.between}>
              <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '600' }}>WORKOUT COACH</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>{timeAgo(latest.end)}</Text>
            </View>
            <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>
              Strength workout done · {latest.durationMin} min
            </Text>
            <Text style={{ color: colors.text, fontSize: 14 }}>What was your top set? Tap to log in 10 seconds.</Text>
          </View>
        </Pressable>
      )}

      <Card>
        <View style={styles.between}>
          <Title>{call.title}</Title>
          <Pill text={PHASE_LABELS[profile.phase]} tone="neutral" />
        </View>
        <Body muted>{call.text}</Body>
        {today && (
          <View style={[styles.row, { gap: space.xl, marginTop: 4 }]}>
            <Stat label="Sleep" value={`${today.sleepHours ?? '–'}`} unit="h" />
            <Stat label="HRV" value={`${today.hrvMs ?? '–'}`} unit="ms" />
            <Stat label="Resting HR" value={`${today.restingHr ?? '–'}`} unit="bpm" />
          </View>
        )}
      </Card>

      <View style={[styles.row, { gap: space.md }]}>
        {[
          ['Week streak', `${recap.weekStreak}`, recap.weekStreak === 1 ? 'week' : 'weeks'],
          ['This week', `${recap.sessionsThisWeek}`, recap.sessionsThisWeek === 1 ? 'session' : 'sessions'],
          ['PRs this month', `${recap.prsThisMonth}`, ''],
        ].map(([label, value, unit]) => (
          <View
            key={label}
            style={{
              flex: 1,
              backgroundColor: colors.card,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              padding: space.md,
            }}
          >
            <Stat label={label} value={value} unit={unit} />
          </View>
        ))}
      </View>

      {older.length > 0 && (
        <>
          <SectionTitle>Also waiting to be logged</SectionTitle>
          {older.map((w) => (
            <Card key={w.id}>
              <View style={styles.between}>
                <View>
                  <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>{w.activityName}</Text>
                  <Body muted>
                    {formatDay(w.start)} at {formatTime(w.start)} · {w.durationMin} min
                  </Body>
                </View>
                <Button small title="Log" onPress={() => router.push({ pathname: '/log', params: { workoutId: w.id } })} />
              </View>
            </Card>
          ))}
        </>
      )}

      <SectionTitle>Your lifts</SectionTitle>
      <Card>
        {settings.exercises.map((ex, i) => {
          const history = historyFor(logs, ex.id);
          const last = history[history.length - 1];
          const insight = liftInsight(history, profile);
          const next = suggestNextTopSet(history, ex.increment, rec.status, profile.phase).target;
          const pill = STATUS_PILL[insight.status];
          return (
            <Pressable
              key={ex.id}
              onPress={() => router.push('/progress')}
              style={{
                paddingVertical: 10,
                borderTopWidth: i === 0 ? 0 : 1,
                borderTopColor: colors.border,
                gap: 4,
              }}
            >
              <View style={styles.between}>
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{ex.name}</Text>
                <Pill text={pill.text} tone={pill.tone} />
              </View>
              <View style={styles.between}>
                <Text style={{ color: colors.muted, fontSize: 14 }}>
                  {last ? `Last ${last.topSet.weight} × ${last.topSet.reps}` : 'Not logged yet'}
                </Text>
                {next && (
                  <Text style={{ color: colors.accent, fontSize: 14, fontWeight: '700' }}>
                    Next {next.weight} × {next.reps}
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </Card>

      <Button title="Log a session without a workout" kind="secondary" onPress={() => router.push('/log')} />
    </Screen>
  );
}
