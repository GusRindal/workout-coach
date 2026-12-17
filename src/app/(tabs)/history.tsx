import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, SectionList, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { groupByMonth, groupSessions, Session } from '@/data/sessions';
import { LiftLog } from '@/data/types';
import { Body, Card, SectionTitle, styles } from '@/ui/components';
import { colors, formatDay, formatTime, space } from '@/ui/theme';

// Every logged session, newest first, grouped by month. Tap an entry to edit
// or delete it. A SectionList keeps this fast once there are years of history.

const column = { width: '100%', maxWidth: 560, alignSelf: 'center' } as const;

function monthLabel(key: string) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export default function HistoryScreen() {
  const { loading, logs, settings, workouts } = useAppData();

  const sections = useMemo(
    () =>
      groupByMonth(groupSessions(logs, settings.exercises)).map((m) => ({
        key: m.key,
        title: monthLabel(m.key),
        data: m.sessions,
      })),
    [logs, settings.exercises]
  );

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} />;

  const nameOf = (id: string) => settings.exercises.find((e) => e.id === id)?.name ?? 'Removed exercise';

  return (
    <SectionList
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[styles.screen, { gap: space.md }]}
      sections={sections}
      keyExtractor={(s) => s.key}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <View style={column}>
          <SectionTitle>{section.title}</SectionTitle>
        </View>
      )}
      renderItem={({ item }) => (
        <SessionCard
          session={item}
          workout={workouts.find((w) => w.id === item.workoutId)}
          nameOf={nameOf}
        />
      )}
      ListEmptyComponent={
        <Card style={column}>
          <Body muted>No sessions yet. Lifts you log will show up here.</Body>
        </Card>
      }
    />
  );
}

function SessionCard({
  session,
  workout,
  nameOf,
}: {
  session: Session;
  workout?: { activityName: string; durationMin: number };
  nameOf: (id: string) => string;
}) {
  const title = workout?.activityName ?? (session.workoutId ? 'Strength workout' : 'Manual entry');
  const details = [formatTime(session.date), workout && `${workout.durationMin} min`].filter(Boolean).join(' · ');

  return (
    <Card style={column}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{formatDay(session.date)}</Text>
        <Text style={{ fontSize: 12, color: colors.muted }}>{details}</Text>
      </View>
      <Body muted>{title}</Body>
      {session.entries.map((l) => (
        <EntryRow key={l.id} log={l} name={nameOf(l.exerciseId)} />
      ))}
    </Card>
  );
}

function EntryRow({ log, name }: { log: LiftLog; name: string }) {
  const extra = log.extraSets.length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Edit or delete this entry"
      onPress={() => router.push({ pathname: '/entry/[id]', params: { id: log.id } })}
      style={({ pressed }) => [{ paddingVertical: 4, opacity: pressed ? 0.5 : 1 }]}
    >
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Body>{name}</Body>
        <View style={styles.row}>
          <Body>
            {log.topSet.weight} × {log.topSet.reps}
          </Body>
          {extra > 0 && <Body muted>+{extra} {extra === 1 ? 'set' : 'sets'}</Body>}
          <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </View>
      </View>
      {log.note ? (
        <Text style={{ fontSize: 13, color: colors.muted }} numberOfLines={2}>
          {log.note}
        </Text>
      ) : null}
    </Pressable>
  );
}
