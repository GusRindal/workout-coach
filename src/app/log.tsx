import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { newId, useAppData } from '@/data/AppData';
import { DEPTH_LABELS, ExerciseConfig, LiftLog, Rir, RIR_LABELS, SetEntry } from '@/data/types';
import { historyFor, recoveryStatus, suggestNextTopSet, Suggestion } from '@/logic/progression';
import { detectPRs, platesPerSide } from '@/logic/records';
import { Body, Button, Card, Chip, NumberField, Screen, SectionTitle, styles, Title } from '@/ui/components';
import { toSet } from '@/ui/setInput';
import { colors, formatDay, formatTime, localDateKey, space } from '@/ui/theme';

// The post-workout logging screen. On iPhone the "workout finished"
// notification opens this screen with the workout's id. The goal is a whole
// session in about ten seconds: lifts are pre-selected, targets pre-filled.

interface Draft {
  weight: string;
  reps: string;
  rir?: Rir;
  extra: { weight: string; reps: string }[];
}

const emptyDraft = (): Draft => ({ weight: '', reps: '', extra: [] });
const RIRS: Rir[] = [0, 1, 2, 3];

/** Lifts logged on the most recent session that fell on the same weekday as `start`. */
function lastSplit(start: string | undefined, logs: LiftLog[]): string[] {
  if (!start) return [];
  const weekday = new Date(start).getDay();
  const sameDay = logs.filter((l) => new Date(l.date).getDay() === weekday).sort((a, b) => b.date.localeCompare(a.date));
  if (!sameDay.length) return [];
  const lastDate = sameDay[0].date.slice(0, 10);
  return Array.from(new Set(sameDay.filter((l) => l.date.slice(0, 10) === lastDate).map((l) => l.exerciseId)));
}

export default function LogScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  const { workouts, logs, settings, recovery, addLogs } = useAppData();
  const workout = workouts.find((w) => w.id === workoutId);
  const { profile } = settings;
  // Coach against recovery on the day of the workout, not today.
  const rec = recoveryStatus(recovery, localDateKey(workout?.start ?? new Date().toISOString())).status;

  // Pre-select the lifts done on the same weekday last time, so a regular
  // split needs zero taps to pick exercises.
  const initialSelection = lastSplit(workout?.start, logs);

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
  const suggestions: Record<string, Suggestion> = Object.fromEntries(
    chosen.map((ex) => [ex.id, suggestNextTopSet(historyFor(logs, ex.id), ex.increment, rec, profile.phase)])
  );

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
        rir: d.rir,
        extraSets: d.extra.map((s) => toSet(s.weight, s.reps)).filter((s): s is SetEntry => s !== null),
      },
    ];
  });

  const withTargets = chosen.filter((ex) => suggestions[ex.id]?.target);
  const hitAll = () =>
    setDrafts((all) => {
      const next = { ...all };
      for (const ex of withTargets) {
        const t = suggestions[ex.id].target!;
        next[ex.id] = { ...(all[ex.id] ?? emptyDraft()), weight: String(t.weight), reps: String(t.reps) };
      }
      return next;
    });

  const save = () => {
    const prIds = newLogs.filter((l) => detectPRs(l, logs).length > 0).map((l) => l.id);
    addLogs(newLogs);
    if (prIds.length) {
      router.replace({ pathname: '/pr', params: { ids: prIds.join(',') } });
    } else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen>
      <Card>
        <Title>{workout ? workout.activityName : 'Manual entry'}</Title>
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

      {withTargets.length > 1 && (
        <Button title={`Hit all ${withTargets.length} targets`} kind="secondary" onPress={hitAll} />
      )}

      {chosen.map((ex) => (
        <ExerciseEntry
          key={ex.id}
          exercise={ex}
          draft={draftFor(ex.id)}
          onChange={(d) => setDraft(ex.id, d)}
          suggestion={suggestions[ex.id]}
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
  suggestion: Suggestion;
}) {
  const target = suggestion.target;
  const extraLabel = exercise.depth === 'allSets' ? 'Other sets' : 'Backoff sets';
  const showExtra = exercise.depth !== 'top' || draft.extra.length > 0;
  const shownWeight = parseFloat(draft.weight) || target?.weight;
  const plates = exercise.barbell && shownWeight ? platesPerSide(shownWeight) : null;

  return (
    <Card>
      <View style={styles.between}>
        <Title>{exercise.name}</Title>
        <Text style={{ fontSize: 12, color: colors.muted }}>{DEPTH_LABELS[exercise.depth]}</Text>
      </View>

      {target && (
        <View style={[styles.between, { backgroundColor: colors.accentSoft, borderRadius: 10, padding: space.md }]}>
          <View>
            <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }}>TARGET</Text>
            <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800' }}>
              {target.weight} × {target.reps}
            </Text>
          </View>
          <Button
            small
            title="Hit it"
            onPress={() => onChange({ ...draft, weight: String(target.weight), reps: String(target.reps) })}
          />
        </View>
      )}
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
      </View>
      {plates && plates.length > 0 && (
        <Text style={{ color: colors.faint, fontSize: 13 }}>Plates per side: {plates.join(' + ')}</Text>
      )}

      <Text style={{ fontSize: 12, color: colors.muted, marginTop: 4 }}>How hard was it? (optional)</Text>
      <View style={[styles.row, { flexWrap: 'wrap', gap: 6 }]}>
        {RIRS.map((r) => (
          <Chip
            key={r}
            label={RIR_LABELS[r]}
            selected={draft.rir === r}
            onPress={() => onChange({ ...draft, rir: draft.rir === r ? undefined : r })}
          />
        ))}
      </View>

      {showExtra && (
        <>
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.muted, marginTop: 4 }}>{extraLabel}</Text>
          {draft.extra.map((s, i) => (
            <View key={i} style={styles.row}>
              <NumberField
                label={`Set ${i + 2} weight`}
                value={s.weight}
                onChange={(v) => onChange({ ...draft, extra: draft.extra.map((x, j) => (j === i ? { ...x, weight: v } : x)) })}
              />
              <NumberField
                label="Reps"
                value={s.reps}
                onChange={(v) => onChange({ ...draft, extra: draft.extra.map((x, j) => (j === i ? { ...x, reps: v } : x)) })}
              />
            </View>
          ))}
        </>
      )}
      <Pressable
        onPress={() => {
          const prev = draft.extra[draft.extra.length - 1];
          const top = toSet(draft.weight, draft.reps);
          // Backoff sets start at about 85% of the top set, rounded to the increment.
          const start = prev
            ? { ...prev }
            : top
              ? { weight: String(Math.round((top.weight * 0.85) / exercise.increment) * exercise.increment), reps: String(top.reps + 2) }
              : { weight: '', reps: '' };
          onChange({ ...draft, extra: [...draft.extra, start] });
        }}
      >
        <Text style={{ color: colors.accent, fontWeight: '600', paddingVertical: 4 }}>+ Add a set</Text>
      </Pressable>
    </Card>
  );
}
