import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { newId, useAppData } from '@/data/AppData';
import { EXERCISE_LIBRARY } from '@/data/liftLibrary';
import { buildFeed, inferType } from '@/logic/feed';
import { recentFirst } from '@/logic/liftOrder';
import {
  CATEGORY_LABELS,
  ExerciseConfig,
  LiftCategory,
  formatWeight,
  isBodyweight,
  LiftLog,
  loadOffset,
  Profile,
  Rir,
  RIR_LABELS,
  SetEntry,
  weightLabel,
  WorkoutType,
} from '@/data/types';
import { liftEmoji, typeEmoji, withEmoji } from '@/ui/emoji';
import { historyFor, RecoveryStatus, suggestNextTopSet, Suggestion } from '@/logic/progression';
import { readiness } from '@/logic/readiness';
import { splitBestSet } from '@/logic/sets';
import { detectPRs, platesPerSide } from '@/logic/records';
import {
  Body,
  Button,
  Card,
  Chip,
  InfoButton,
  LabelRow,
  NumberField,
  Screen,
  SectionTitle,
  styles,
  Title,
} from '@/ui/components';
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
  // workoutId: a Health workout. day: a day of manual entries (YYYY-MM-DD), opened from History.
  const { workoutId, day } = useLocalSearchParams<{ workoutId?: string; day?: string }>();
  const { workouts, logs, settings, recovery, addLogs, replaceLogs, addExercise, refreshHealth, loading, celebrate, deleteLogs } =
    useAppData();
  const workout = workouts.find((w) => w.id === workoutId);
  // Opening a workout that already has entries edits them instead of adding duplicates.
  const existing = workoutId
    ? logs.filter((l) => l.workoutId === workoutId)
    : day
      ? logs.filter((l) => !l.workoutId && localDateKey(l.date) === day)
      : [];
  const [showMore, setShowMore] = useState(false);
  // Workout types picked by tap; null until the first tap (then it follows what's logged).
  const [typeIds, setTypeIds] = useState<string[] | null>(null);
  // Opened from a notification for a workout the app hasn't loaded yet: fetch it.
  useEffect(() => {
    if (workoutId && !workout && !loading) refreshHealth().catch(() => {});
    // Only when the id or loading state changes, not on every refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workoutId, loading]);
  const { profile } = settings;
  // Coach against recovery on the day of the workout, not today.
  // Judge readiness as of when the workout started, not now.
  const rec = readiness(recovery, workouts, workout ? new Date(workout.start).getTime() : undefined).status;

  // Pre-select the lifts done on the same weekday last time, so a regular
  // split needs zero taps to pick exercises.
  const initialSelection = existing.length ? existing.map((l) => l.exerciseId) : lastSplit(workout?.start, logs);

  const [picked, setPicked] = useState<string[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(
      existing.map((l) => [
        l.exerciseId,
        {
          weight: String(l.topSet.weight),
          reps: String(l.topSet.reps),
          rir: l.rir,
          extra: l.extraSets.map((x) => ({ weight: String(x.weight), reps: String(x.reps) })),
        },
      ])
    )
  );
  // Logs from before this workout, so editing a workout doesn't compare it with itself.
  const priorLogs = existing.length ? logs.filter((l) => !existing.includes(l)) : logs;
  // Until the user taps a chip, follow the pre-selection (it can arrive late
  // if this screen was opened directly while data was still loading).
  const selected = picked ?? initialSelection;

  const toggle = (id: string) =>
    setPicked(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  const draftFor = (id: string) => drafts[id] ?? emptyDraft();
  const setDraft = (id: string, d: Draft) => setDrafts((all) => ({ ...all, [id]: d }));

  // In the order they were picked; lifts not tracked yet come from the library and are added on save.
  const configOf = (id: string) => settings.exercises.find((e) => e.id === id) ?? EXERCISE_LIBRARY.find((e) => e.id === id);
  const chosen = selected.map(configOf).filter((e): e is ExerciseConfig => !!e);
  const inferred = inferType(selected, settings.workouts);
  const savedTypes = existing.find((l) => l.typeIds?.length)?.typeIds;
  const pickedTypeIds = typeIds ?? savedTypes ?? (inferred ? [inferred.id] : []);
  const types = pickedTypeIds
    .map((id) => settings.workouts.find((t) => t.id === id))
    .filter((t): t is WorkoutType => !!t);
  const typeName = types.length ? types.map((t) => t.name).join(' + ') : undefined;
  const toggleType = (id: string) =>
    setTypeIds(pickedTypeIds.includes(id) ? pickedTypeIds.filter((x) => x !== id) : [...pickedTypeIds, id]);
  // The most recent session with these same types, for "same lifts as last time".
  const sameSet = (ids: string[]) => ids.length === pickedTypeIds.length && ids.every((id) => pickedTypeIds.includes(id));
  const lastOfType = types.length
    ? buildFeed([], priorLogs, settings.workouts).find((i) => i.entries.length && sameSet(i.typeIds))
    : undefined;
  const suggestions: Record<string, Suggestion> = Object.fromEntries(
    chosen.map((ex) => [ex.id, suggestionFor(ex, priorLogs, rec, profile)])
  );
  const allLifts = [...settings.exercises, ...EXERCISE_LIBRARY.filter((l) => !settings.exercises.some((e) => e.id === l.id))];
  // Suggestions: recently logged lifts first, then ones you track, then the rest.
  const typeLifts = recentFirst(
    types.length
      ? [...new Set(types.flatMap((t) => t.liftIds))].map(configOf).filter((e): e is ExerciseConfig => !!e)
      : settings.exercises,
    logs,
    settings.exercises
  );
  const otherLifts = recentFirst(
    allLifts.filter((e) => !typeLifts.some((t) => t.id === e.id) && !selected.includes(e.id)),
    logs,
    settings.exercises
  );

  const newLogs: LiftLog[] = chosen.flatMap((ex) => {
    const d = draftFor(ex.id);
    // Plain bodyweight reps: an empty weight means no added weight.
    const blank = isBodyweight(ex) ? '0' : '';
    const sets = [toSet(d.weight || blank, d.reps), ...d.extra.map((x) => toSet(x.weight || blank, x.reps))].filter(
      (x): x is SetEntry => x !== null
    );
    if (!sets.length) return [];
    // The best set (highest e1RM) is the top set that targets and trends use.
    const { top, rest } = splitBestSet(sets, loadOffset(ex, profile));
    return [
      {
        id: existing.find((l) => l.exerciseId === ex.id)?.id ?? newId('log'),
        exerciseId: ex.id,
        date:
          workout?.start ??
          existing.find((l) => l.exerciseId === ex.id)?.date ??
          existing[0]?.date ??
          // A day picked in Catch up: log it at noon that day.
          (day && day !== localDateKey(new Date().toISOString()) ? new Date(`${day}T12:00:00`).toISOString() : new Date().toISOString()),
        workoutId: workout?.id,
        topSet: top,
        rir: d.rir,
        extraSets: rest,
        note: existing.find((l) => l.exerciseId === ex.id)?.note,
        sessionName: typeName,
        typeIds: types.length ? types.map((t) => t.id) : undefined,
      },
    ];
  });

  const offsetOf = (id: string) => loadOffset(settings.exercises.find((e) => e.id === id), profile);
  const save = () => {
    const prIds = newLogs.filter((l) => detectPRs(l, priorLogs, offsetOf(l.exerciseId)).length > 0).map((l) => l.id);
    // Confetti for a record or any target met (weight and reps at least the target's).
    const hitTarget = newLogs.some((l) => {
      const t = suggestions[l.exerciseId]?.target;
      return t && l.topSet.weight >= t.weight && l.topSet.reps >= t.reps;
    });
    if (prIds.length || hitTarget) celebrate();
    // Lifts picked from the library start being tracked.
    for (const ex of chosen) if (!settings.exercises.some((e) => e.id === ex.id)) addExercise(ex);
    // Editing a whole session: lifts removed here are deleted, new ones added.
    if (existing.length) replaceLogs(existing.map((l) => l.id), newLogs);
    else addLogs(newLogs);
    if (prIds.length) {
      router.replace({ pathname: '/pr', params: { ids: prIds.join(',') } });
    } else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen>
      <Card>
        <Title>
          {workout ? workout.activityName : existing.length ? formatDay(existing[0].date) : day ? formatDay(`${day}T12:00:00`) : 'Manual entry'}
        </Title>
        <Body muted>
          {workout
            ? `${formatDay(workout.start)} at ${formatTime(workout.start)} · ${workout.durationMin} min · ${workout.activeEnergyKcal ?? '–'} kcal`
            : existing.length
              ? 'Manual entry. Add or remove lifts, or change any set.'
              : 'Not linked to a workout from Apple Health.'}
        </Body>
      </Card>

      <SectionTitle>Workout (pick one or more)</SectionTitle>
      <View style={[styles.row, { flexWrap: 'wrap' }]}>
        {settings.workouts.map((t) => (
          <Chip
            key={t.id}
            label={withEmoji(t.name, typeEmoji(t))}
            selected={pickedTypeIds.includes(t.id)}
            onPress={() => toggleType(t.id)}
          />
        ))}
      </View>
      {lastOfType && chosen.length === 0 && (
        <Button
          kind="secondary"
          title={`Same as last ${typeName}: ${lastOfType.entries
            .map((e) => configOf(e.exerciseId)?.name)
            .filter(Boolean)
            .join(', ')}`}
          onPress={() => setPicked([...new Set(lastOfType.entries.map((e) => e.exerciseId))])}
        />
      )}

      {chosen.map((ex) => (
        <ExerciseEntry
          key={ex.id}
          exercise={ex}
          draft={draftFor(ex.id)}
          onChange={(d) => setDraft(ex.id, d)}
          onRemove={() => toggle(ex.id)}
          suggestion={suggestions[ex.id]}
        />
      ))}

      <SectionTitle>{chosen.length ? 'Tap to add another lift' : 'Tap lifts to add'} · recent first</SectionTitle>
      <View style={[styles.row, { flexWrap: 'wrap' }]}>
        {typeLifts
          .filter((e) => !selected.includes(e.id))
          .map((e) => (
            <Chip key={e.id} label={`+ ${withEmoji(e.name, liftEmoji(e.id, e.category))}`} selected={false} onPress={() => toggle(e.id)} />
          ))}
        <Chip label={showMore ? 'Fewer lifts' : 'More lifts…'} selected={false} onPress={() => setShowMore((m) => !m)} />
      </View>
      {showMore &&
        (Object.keys(CATEGORY_LABELS) as LiftCategory[]).map((cat) => {
          const lifts = otherLifts.filter((e) => (e.category ?? 'arms') === cat);
          if (!lifts.length) return null;
          return (
            <View key={cat} style={{ gap: 6 }}>
              <Text style={styles.fieldLabel}>{CATEGORY_LABELS[cat]}</Text>
              <View style={[styles.row, { flexWrap: 'wrap' }]}>
                {lifts.map((e) => (
                  <Chip key={e.id} label={`+ ${withEmoji(e.name, liftEmoji(e.id, e.category))}`} selected={false} onPress={() => toggle(e.id)} />
                ))}
              </View>
            </View>
          );
        })}

      <Button
        title={
          existing.length
            ? 'Save changes'
            : newLogs.length
              ? `Save ${newLogs.length} ${newLogs.length === 1 ? 'lift' : 'lifts'}`
              : 'Save'
        }
        onPress={save}
        disabled={newLogs.length === 0 && existing.length === 0}
      />
      {existing.length > 0 && (
        <Button
          kind="danger"
          title={`Delete ${existing.length === 1 ? 'this lift' : `all ${existing.length} lifts`} from this workout`}
          onPress={() => {
            deleteLogs(existing.map((l) => l.id));
            if (router.canGoBack()) router.back();
            else router.replace('/');
          }}
        />
      )}
    </Screen>
  );
}

function ExerciseEntry({
  exercise,
  draft,
  onChange,
  onRemove,
  suggestion,
}: {
  exercise: ExerciseConfig;
  draft: Draft;
  onChange: (d: Draft) => void;
  onRemove: () => void;
  suggestion: Suggestion;
}) {
  const target = suggestion.target;
  const shownWeight = parseFloat(draft.weight) || target?.weight;
  const plates = exercise.barbell && shownWeight ? platesPerSide(shownWeight) : null;
  const bw = isBodyweight(exercise);

  return (
    <Card>
      <View style={styles.between}>
        <Title>{withEmoji(exercise.name, liftEmoji(exercise.id, exercise.category))}</Title>
        <View style={[styles.row, { gap: 8 }]}>
          <Text style={{ fontSize: 12, color: colors.muted }}>
            {draft.extra.length ? `${draft.extra.length + 1} sets` : '1 set'}
          </Text>
          <Pressable onPress={onRemove} accessibilityLabel={`Remove ${exercise.name}`} hitSlop={8}>
            <Ionicons name="close-circle" size={22} color={colors.faint} />
          </Pressable>
        </View>
      </View>

      {target && (
        <View style={[styles.between, { backgroundColor: colors.accentSoft, borderRadius: 10, padding: space.md }]}>
          <View>
            <View style={[styles.row, { gap: 4 }]}>
              <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }}>TARGET</Text>
              <InfoButton topic="target" size={14} />
            </View>
            <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800' }}>
              {formatWeight(target.weight, exercise)} × {target.reps}
            </Text>
          </View>
        </View>
      )}
      <Body muted>{suggestion.message}</Body>

      <View style={[styles.row, { alignItems: 'flex-end' }]}>
        <NumberField
          label={draft.extra.length ? `Set 1 ${weightLabel(exercise).toLowerCase()}` : weightLabel(exercise)}
          value={draft.weight}
          placeholder={target ? String(target.weight) : bw ? '0' : ''}
          onChange={(v) => onChange({ ...draft, weight: v })}
          signed={bw}
          info={bw ? 'bodyweightLift' : undefined}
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

      <LabelRow label="How hard was your hardest set?" info="rir" style={{ marginTop: 4, marginBottom: 0 }} />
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

      {draft.extra.map((s, i) => (
        <View key={i} style={[styles.row, { alignItems: 'flex-end' }]}>
          <NumberField
            label={`Set ${i + 2} weight`}
            signed={bw}
            value={s.weight}
            onChange={(v) => onChange({ ...draft, extra: draft.extra.map((x, j) => (j === i ? { ...x, weight: v } : x)) })}
          />
          <NumberField
            label="Reps"
            value={s.reps}
            onChange={(v) => onChange({ ...draft, extra: draft.extra.map((x, j) => (j === i ? { ...x, reps: v } : x)) })}
          />
          <Pressable
            accessibilityLabel={`Remove set ${i + 2}`}
            hitSlop={8}
            onPress={() => onChange({ ...draft, extra: draft.extra.filter((_, j) => j !== i) })}
            style={{ paddingVertical: 12 }}
          >
            <Ionicons name="close-circle" size={22} color={colors.faint} />
          </Pressable>
        </View>
      ))}
      <Pressable
        onPress={() => {
          const prev = draft.extra[draft.extra.length - 1];
          const top = toSet(draft.weight, draft.reps);
          // A new set copies the one before it; change what's different.
          const start = prev ? { ...prev } : top ? { weight: String(top.weight), reps: String(top.reps) } : { weight: '', reps: '' };
          onChange({ ...draft, extra: [...draft.extra, start] });
        }}
      >
        <Text style={{ color: colors.accent, fontWeight: '600', paddingVertical: 4 }}>+ Add a set</Text>
      </Pressable>
    </Card>
  );
}

/** Next target for a lift, accounting for body weight on pull-ups and dips. */
function suggestionFor(ex: ExerciseConfig, logs: LiftLog[], rec: RecoveryStatus, profile: Profile) {
  return suggestNextTopSet(historyFor(logs, ex.id), ex.increment, rec, profile.phase, {
    offset: loadOffset(ex, profile),
    fmt: (w) => formatWeight(w, ex),
  });
}
