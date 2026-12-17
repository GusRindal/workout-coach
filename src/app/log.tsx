import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { newId, useAppData } from '@/data/AppData';
import { DEPTH_LABELS, ExerciseConfig, LiftLog, SetEntry } from '@/data/types';
import { historyFor, recoveryStatus, suggestNextTopSet } from '@/logic/progression';
import { Body, Button, Card, Chip, NumberField, Screen, SectionTitle, styles } from '@/ui/components';
import { colors, formatDay, formatTime, localDateKey } from '@/ui/theme';

// The post-workout logging screen. In milestone 3 the "workout finished"
// notification will open this screen with the workout's id.

interface Draft {
  weight: string;
  reps: string;
  extra: { weight: string; reps: string }[];
}

const emptyDraft = (): Draft => ({ weight: '', reps: '', extra: [] });

function toSet(w: string, r: string): SetEntry | null {
  const weight = parseFloat(w);
  const reps = parseInt(r, 10);
  if (!(weight >= 0) || !(reps > 0)) return null;
  return { weight, reps };
}

export default function LogScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  const { workouts, logs, settings, recovery, addLogs } = useAppData();
  const workout = workouts.find((w) => w.id === workoutId);
  // Coach against recovery on the day of the workout, not today.
  const rec = recoveryStatus(recovery, localDateKey(workout?.start ?? new Date().toISOString())).status;

  // Pre-select the lifts done on the same weekday last time, so a regular
  // split needs zero taps to pick exercises.
  const initialSelection = useMemo(() => {
    if (!workout) return [] as string[];
    const weekday = new Date(workout.start).getDay();
    const sameDay = logs
      .filter((l) => new Date(l.date).getDay() === weekday)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (!sameDay.length) return [];
    const lastDate = sameDay[0].date.slice(0, 10);
    return Array.from(new Set(sameDay.filter((l) => l.date.slice(0, 10) === lastDate).map((l) => l.exerciseId)));
  }, [workout, logs]);

  const [picked, setPicked] = useState<string[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  // Until the user taps a chip, follow the pre-selection (it can arrive late
  // if this screen was opened directly while data was still loading).
  const selected = picked ?? initialSelection;

  const toggle = (id: string) =>
    setPicked(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const draftFor = (id: string) => drafts[id] ?? emptyDraft();
  const setDraft = (id: string, d: Draft) => setDrafts((all) => ({ ...all, [id]: d }));

  const chosen = settings.exercises.filter((e) => selected.includes(e.id));
  const newLogs: LiftLog[] = chosen.flatMap((ex) => {
    const d = draftFor(ex.id);
    const top = toSet(d.weight, d.reps);
    if (!top) return [];
    return [
      {
        id: newId('log'),
        exerciseId: ex.id,
        date: workout?.start ?? new Date().toISOString(),
        workoutId: workout?.id,
        topSet: top,
        extraSets: d.extra.map((s) => toSet(s.weight, s.reps)).filter((s): s is SetEntry => s !== null),
      },
    ];
  });

  const save = () => {
    addLogs(newLogs);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen>
      <Card>
        <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>
          {workout ? workout.activityName : 'Manual entry'}
        </Text>
        <Body muted>
          {workout
            ? `${formatDay(workout.start)} at ${formatTime(workout.start)} · ${workout.durationMin} min · ${workout.activeEnergyKcal ?? '–'} kcal`
            : 'Not linked to a workout from Apple Health.'}
        </Body>
      </Card>

      <SectionTitle>What did you do?</SectionTitle>
      <View style={[styles.row, { flexWrap: 'wrap' }]}>
        {settings.exercises.map((e) => (
          <Chip key={e.id} label={e.name} selected={selected.includes(e.id)} onPress={() => toggle(e.id)} />
        ))}
      </View>

      {chosen.map((ex) => (
        <ExerciseEntry
          key={ex.id}
          exercise={ex}
          draft={draftFor(ex.id)}
          onChange={(d) => setDraft(ex.id, d)}
          suggestion={suggestNextTopSet(historyFor(logs, ex.id), ex.increment, rec)}
        />
      ))}

      <Button
        title={newLogs.length ? `Save ${newLogs.length} ${newLogs.length === 1 ? 'lift' : 'lifts'}` : 'Save'}
        onPress={save}
        disabled={newLogs.length === 0}
      />
    </Screen>
  );
}

function ExerciseEntry({
  exercise,
  draft,
  onChange,
  suggestion,
}: {
  exercise: ExerciseConfig;
  draft: Draft;
  onChange: (d: Draft) => void;
  suggestion: ReturnType<typeof suggestNextTopSet>;
}) {
  const target = suggestion.target;
  const extraLabel = exercise.depth === 'allSets' ? 'Other sets' : 'Backoff sets';
  const showExtra = exercise.depth !== 'top' || draft.extra.length > 0;

  return (
    <Card>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{exercise.name}</Text>
        <Text style={{ fontSize: 12, color: colors.muted }}>{DEPTH_LABELS[exercise.depth]}</Text>
      </View>
      <Body muted>{suggestion.message}</Body>

      <View style={[styles.row, { alignItems: 'flex-end' }]}>
        <NumberField
          label="Top set weight (lb)"
          value={draft.weight}
          placeholder={target ? String(target.weight) : ''}
          onChange={(v) => onChange({ ...draft, weight: v })}
        />
        <NumberField
          label="Reps"
          value={draft.reps}
          placeholder={target ? String(target.reps) : ''}
          onChange={(v) => onChange({ ...draft, reps: v })}
        />
        {target && (
          <Pressable
            onPress={() => onChange({ ...draft, weight: String(target.weight), reps: String(target.reps) })}
            style={{ paddingVertical: 11, paddingHorizontal: 10 }}
          >
            <Text style={{ color: colors.accent, fontWeight: '600' }}>Hit it</Text>
          </Pressable>
        )}
      </View>

      {showExtra && (
        <>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.muted, marginTop: 4 }}>{extraLabel}</Text>
          {draft.extra.map((s, i) => (
            <View key={i} style={styles.row}>
              <NumberField
                label={`Set ${i + 2} weight`}
                value={s.weight}
                onChange={(v) => {
                  const extra = [...draft.extra];
                  extra[i] = { ...s, weight: v };
                  onChange({ ...draft, extra });
                }}
              />
              <NumberField
                label="Reps"
                value={s.reps}
                onChange={(v) => {
                  const extra = [...draft.extra];
                  extra[i] = { ...s, reps: v };
                  onChange({ ...draft, extra });
                }}
              />
            </View>
          ))}
        </>
      )}
      <Pressable
        onPress={() => {
          const prev = draft.extra[draft.extra.length - 1];
          onChange({ ...draft, extra: [...draft.extra, prev ? { ...prev } : { weight: '', reps: '' }] });
        }}
      >
        <Text style={{ color: colors.accent, fontWeight: '600', paddingVertical: 4 }}>+ Add a set</Text>
      </Pressable>
    </Card>
  );
}
