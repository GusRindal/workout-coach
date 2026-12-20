import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { formatWeight } from '@/data/types';
import { Button, Card, NumberField, Pill, styles, Title } from './components';
import { dayTodo } from '@/logic/catchup';
import { colors, formatDay, formatTime, localDateKey, space } from './theme';

/**
 * One day's check-in: last night's sleep (from Apple Health or typed in), the
 * strength workouts that day with a Log button, lifts already logged, and a
 * way to log lifts by hand.
 */
export function DayPanel({ date, title }: { date: string; title?: string }) {
  const { recovery, workouts, logs, settings, manual, setManualSleep } = useAppData();
  const day = recovery.find((r) => r.date === date);
  const manualSleep = manual[date]?.sleepHours;
  const [sleep, setSleep] = useState(manualSleep != null ? String(manualSleep) : '');
  const [editing, setEditing] = useState(false);
  const loggedIds = new Set(logs.map((l) => l.workoutId));
  const todo = dayTodo(date, recovery, workouts, loggedIds);
  const dayWorkouts = workouts.filter((w) => localDateKey(w.start) === date);
  const strength = dayWorkouts.filter((w) => w.kind === 'strength');
  const otherWorkouts = dayWorkouts.filter((w) => w.kind !== 'strength');
  const manualLogs = logs.filter((l) => !l.workoutId && localDateKey(l.date) === date);
  const nameOf = (id: string) => settings.exercises.find((e) => e.id === id);

  const saveSleep = () => {
    const h = parseFloat(sleep);
    setManualSleep(date, h > 0 && h < 24 ? h : undefined);
    setEditing(false);
  };

  return (
    <Card>
      <View style={styles.between}>
        <Title size={18}>{title ?? formatDay(`${date}T12:00:00`)}</Title>
        {todo.count > 0 ? (
          <Pill text={`${todo.count} to do`} tone="warn" />
        ) : (
          <Pill text="All set" tone="good" />
        )}
      </View>

      {/* Sleep */}
      <View style={[styles.between, { paddingVertical: 4 }]}>
        <View style={[styles.row, { gap: 8 }]}>
          <Ionicons name="moon" size={18} color={colors.info} />
          <Text style={{ color: colors.text, fontSize: 15 }}>
            Sleep{' '}
            {day?.sleepHours != null ? (
              <Text style={{ fontWeight: '800' }}>
                {day.sleepHours} h{manualSleep != null ? ' (typed in)' : ''}
              </Text>
            ) : (
              <Text style={{ color: colors.warn }}>missing</Text>
            )}
          </Text>
        </View>
        {!editing && (
          <Button small kind="secondary" title={day?.sleepHours != null ? 'Edit' : 'Add'} onPress={() => setEditing(true)} />
        )}
      </View>
      {editing && (
        <View style={[styles.row, { alignItems: 'flex-end' }]}>
          <NumberField label="Hours asleep the night before" value={sleep} placeholder="e.g. 7.5" onChange={setSleep} />
          <Button title="Save" onPress={saveSleep} />
          {manualSleep != null && (
            <Button
              kind="ghost"
              title="Clear"
              onPress={() => {
                setManualSleep(date, undefined);
                setSleep('');
                setEditing(false);
              }}
            />
          )}
        </View>
      )}

      {/* Strength workouts from Apple Health */}
      {strength.map((w) => {
        const entries = logs.filter((l) => l.workoutId === w.id);
        return (
          <View key={w.id} style={[styles.between, { paddingVertical: 4, borderTopWidth: 1, borderTopColor: colors.border }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={[styles.row, { gap: 8 }]}>
                <Ionicons name="barbell" size={18} color={colors.accent} />
                <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
                  {formatTime(w.start)} · {w.durationMin} min
                </Text>
              </View>
              {entries.length > 0 && (
                <Text style={{ color: colors.muted, fontSize: 13, marginLeft: 26 }} numberOfLines={1}>
                  {entries
                    .map((l) => `${nameOf(l.exerciseId)?.name ?? 'Lift'} ${formatWeight(l.topSet.weight, nameOf(l.exerciseId))} × ${l.topSet.reps}`)
                    .join(', ')}
                </Text>
              )}
            </View>
            <Button
              small
              kind={entries.length ? 'secondary' : 'primary'}
              title={entries.length ? 'Edit' : 'Log lifts'}
              onPress={() => router.push({ pathname: '/log', params: { workoutId: w.id } })}
            />
          </View>
        );
      })}

      {/* Lifts logged by hand that day */}
      {manualLogs.length > 0 && (
        <View style={[styles.between, { paddingVertical: 4, borderTopWidth: 1, borderTopColor: colors.border }]}>
          <View style={[styles.row, { gap: 8, flex: 1 }]}>
            <Ionicons name="create" size={18} color={colors.accent} />
            <Text style={{ color: colors.muted, fontSize: 13, flex: 1 }} numberOfLines={2}>
              {manualLogs
                .map((l) => `${nameOf(l.exerciseId)?.name ?? 'Lift'} ${formatWeight(l.topSet.weight, nameOf(l.exerciseId))} × ${l.topSet.reps}`)
                .join(', ')}
            </Text>
          </View>
          <Button small kind="secondary" title="Edit" onPress={() => router.push({ pathname: '/log', params: { day: date } })} />
        </View>
      )}

      {otherWorkouts.length > 0 && (
        <Text style={{ color: colors.muted, fontSize: 13 }}>
          Also: {otherWorkouts.map((w) => `${w.activityName} ${w.durationMin} min${w.distanceMi ? ` (${w.distanceMi} mi)` : ''}`).join(', ')}
        </Text>
      )}

      {manualLogs.length === 0 && (
        <View style={{ marginTop: space.xs }}>
          <Button
            small
            kind="ghost"
            title={strength.length ? '+ Lifts that weren’t tracked by your watch' : '+ Log lifts for this day'}
            onPress={() => router.push({ pathname: '/log', params: { day: date } })}
          />
        </View>
      )}
    </Card>
  );
}
