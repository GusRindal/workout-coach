import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { ExerciseConfig, isBodyweight, LiftLog, Rir, RIR_LABELS, SetEntry, weightLabel } from '@/data/types';
import { Body, Button, Card, Chip, LabelRow, NumberField, Screen, styles } from '@/ui/components';
import { toSet } from '@/ui/setInput';
import { colors, formatDay, formatTime } from '@/ui/theme';

// Edit or delete one past entry. Opened from the recent entries on Today
// (and later from the History screen).

interface SetDraft {
  weight: string;
  reps: string;
}

const toDraft = (s: SetEntry): SetDraft => ({ weight: String(s.weight), reps: String(s.reps) });

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function EditEntryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { loading, logs, settings, updateLog, deleteLog } = useAppData();
  const log = logs.find((l) => l.id === id);

  if (loading) return null;
  if (!log) {
    return (
      <Screen>
        <Card>
          <Body muted>This entry doesn&apos;t exist any more.</Body>
          <Button title="Back" kind="secondary" onPress={close} />
        </Card>
      </Screen>
    );
  }
  const ex = settings.exercises.find((e) => e.id === log.exerciseId);
  const name = ex?.name ?? 'Removed exercise';
  // Key on the id so the form starts fresh if a different entry is opened.
  return <EditForm key={log.id} log={log} name={name} exercise={ex} onSave={updateLog} onDelete={deleteLog} />;
}

function EditForm({
  log,
  name,
  exercise,
  onSave,
  onDelete,
}: {
  log: LiftLog;
  name: string;
  exercise?: ExerciseConfig;
  onSave: (log: LiftLog) => void;
  onDelete: (id: string) => void;
}) {
  const [top, setTop] = useState<SetDraft>(toDraft(log.topSet));
  const [extra, setExtra] = useState<SetDraft[]>(log.extraSets.map(toDraft));
  const [note, setNote] = useState(log.note ?? '');
  const [rir, setRir] = useState<Rir | undefined>(log.rir);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const bw = exercise ? isBodyweight(exercise) : false;
  const topSet = toSet(top.weight || (bw ? '0' : ''), top.reps);
  const setExtraAt = (i: number, s: SetDraft) => setExtra(extra.map((x, j) => (j === i ? s : x)));

  const save = () => {
    if (!topSet) return;
    const trimmed = note.trim();
    onSave({
      ...log,
      topSet,
      rir,
      extraSets: extra.map((s) => toSet(s.weight, s.reps)).filter((s): s is SetEntry => s !== null),
      note: trimmed ? trimmed : undefined,
    });
    close();
  };

  const remove = () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    onDelete(log.id);
    close();
  };

  return (
    <Screen>
      <Card>
        <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>{name}</Text>
        <Body muted>
          {formatDay(log.date)} at {formatTime(log.date)}
          {log.workoutId ? ' · from Apple Health' : ' · manual entry'}
        </Body>
      </Card>

      <Card>
        <View style={styles.row}>
          <NumberField
            label={exercise ? weightLabel(exercise) : 'Top set weight (lb)'}
            value={top.weight}
            signed={bw}
            info={bw ? 'bodyweightLift' : undefined}
            onChange={(v) => setTop({ ...top, weight: v })}
          />
          <NumberField label="Reps" value={top.reps} onChange={(v) => setTop({ ...top, reps: v })} />
        </View>

        <LabelRow label="How hard was it?" info="rir" />
        <View style={[styles.row, { flexWrap: 'wrap', gap: 6 }]}>
          {([0, 1, 2, 3] as Rir[]).map((r) => (
            <Chip key={r} label={RIR_LABELS[r]} selected={rir === r} onPress={() => setRir(rir === r ? undefined : r)} />
          ))}
        </View>

        {extra.length > 0 && (
          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.muted, marginTop: 4 }}>Other sets</Text>
        )}
        {extra.map((s, i) => (
          <View key={i} style={[styles.row, { alignItems: 'flex-end' }]}>
            <NumberField label={`Set ${i + 2} weight`} signed={bw} value={s.weight} onChange={(v) => setExtraAt(i, { ...s, weight: v })} />
            <NumberField label="Reps" value={s.reps} onChange={(v) => setExtraAt(i, { ...s, reps: v })} />
            <Pressable
              accessibilityLabel={`Remove set ${i + 2}`}
              onPress={() => setExtra(extra.filter((_, j) => j !== i))}
              style={{ paddingVertical: 11, paddingHorizontal: 10 }}
            >
              <Text style={{ color: colors.danger, fontWeight: '600' }}>Remove</Text>
            </Pressable>
          </View>
        ))}
        <Pressable
          onPress={() => {
            const prev = extra[extra.length - 1] ?? top;
            setExtra([...extra, { ...prev }]);
          }}
        >
          <Text style={{ color: colors.accent, fontWeight: '600', paddingVertical: 4 }}>+ Add a set</Text>
        </Pressable>

        <Text style={styles.fieldLabel}>Note</Text>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Optional"
          placeholderTextColor={colors.placeholder}
          multiline
          style={styles.input}
        />
      </Card>

      <Button title="Save changes" onPress={save} disabled={!topSet} />
      <Button title={confirmingDelete ? 'Tap again to delete' : 'Delete entry'} kind="danger" onPress={remove} />
    </Screen>
  );
}
