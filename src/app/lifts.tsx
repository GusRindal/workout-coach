import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { liftEmoji, typeEmoji, withEmoji } from '@/ui/emoji';
import { EXERCISE_LIBRARY } from '@/data/liftLibrary';
import { CATEGORY_LABELS, Equipment, EQUIPMENT_LABELS, equipmentOf, LiftCategory } from '@/data/types';
import { Body, Button, Card, Chip, LabelRow, Screen, SectionTitle, Segmented, styles, Title } from '@/ui/components';
import { colors, space } from '@/ui/theme';

// Add, remove and edit tracked lifts. Opened from the + tile on Today and from
// Settings. Removing a lift hides it; its logged sessions stay in History.

const EQUIPMENT_OPTIONS = (Object.keys(EQUIPMENT_LABELS) as Equipment[]).map((value) => ({
  value,
  label: value === 'bodyweight' ? 'Body' : EQUIPMENT_LABELS[value],
}));

export default function LiftsScreen() {
  const { settings, updateExercise, addExercise, removeExercise } = useAppData();
  const [newName, setNewName] = useState('');
  const [newEquipment, setNewEquipment] = useState<Equipment>('machine');
  const [open, setOpen] = useState<string | null>(null);
  const untracked = EXERCISE_LIBRARY.filter((l) => !settings.exercises.some((e) => e.id === l.id));

  return (
    <Screen>
      <SectionTitle>Tracking</SectionTitle>
      <Card>
        {settings.exercises.length === 0 && <Body muted>No lifts yet. Add some below.</Body>}
        {settings.exercises.map((ex, i) => {
          const expanded = open === ex.id;
          return (
            <View key={ex.id} style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border, paddingVertical: 8, gap: 8 }}>
              <View style={styles.between}>
                <Pressable
                  onPress={() => updateExercise({ ...ex, focused: !ex.focused })}
                  accessibilityLabel={ex.focused ? `Hide ${ex.name} from Today` : `Show ${ex.name} on Today`}
                  hitSlop={8}
                  style={{ marginRight: 6 }}
                >
                  <Ionicons name={ex.focused ? 'eye' : 'eye-off-outline'} size={20} color={ex.focused ? colors.accent : colors.faint} />
                </Pressable>
                <Pressable onPress={() => setOpen(expanded ? null : ex.id)} style={[styles.row, { flex: 1 }]}>
                  <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={16} color={colors.muted} />
                  <Title size={16}>{withEmoji(ex.name, liftEmoji(ex.id, ex.category))}</Title>
                  <Text style={{ color: colors.faint, fontSize: 12 }}>{EQUIPMENT_LABELS[equipmentOf(ex)]}</Text>
                </Pressable>
                <Pressable onPress={() => removeExercise(ex.id)} accessibilityLabel={`Remove ${ex.name}`} hitSlop={8}>
                  <Ionicons name="remove-circle" size={24} color={colors.danger} />
                </Pressable>
              </View>
              {expanded && (
                <View style={{ gap: 6, paddingLeft: 22 }}>
                  <LabelRow label="Equipment" />
                  <Segmented
                    options={EQUIPMENT_OPTIONS}
                    value={equipmentOf(ex)}
                    onChange={(equipment) => updateExercise({ ...ex, equipment, barbell: equipment === 'barbell' && !!ex.barbell })}
                  />
                  <LabelRow label="Weight jump when progressing" info="increment" />
                  <Segmented
                    options={['2.5', '5', '10'].map((v) => ({ value: v, label: `${v} lb` }))}
                    value={String(ex.increment)}
                    onChange={(v) => updateExercise({ ...ex, increment: parseFloat(v) })}
                  />
                  {equipmentOf(ex) === 'barbell' && (
                    <Pressable onPress={() => updateExercise({ ...ex, barbell: !ex.barbell })} style={[styles.row, { paddingTop: 2 }]}>
                      <Ionicons name={ex.barbell ? 'checkbox' : 'square-outline'} size={20} color={ex.barbell ? colors.accent : colors.faint} />
                      <Text style={{ color: colors.text, fontSize: 14 }}>Show plates per side (45 lb bar)</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </Card>
      <View style={[styles.row, { gap: 4 }]}>
        <Ionicons name="eye" size={16} color={colors.accent} />
        <Body muted>= shown on Today, with due reminders.</Body>
      </View>
      <Body muted>Removing a lift hides it. Its sessions stay in History, and adding it back brings them back.</Body>

      <SectionTitle>Workouts</SectionTitle>
      <WorkoutTypes />

      <SectionTitle>Add lifts</SectionTitle>
      <Card>
        {(Object.keys(CATEGORY_LABELS) as LiftCategory[]).map((cat) => {
          const lifts = untracked.filter((e) => e.category === cat);
          if (!lifts.length) return null;
          return (
            <View key={cat} style={{ gap: 6 }}>
              <Text style={styles.fieldLabel}>{CATEGORY_LABELS[cat]}</Text>
              <View style={[styles.row, { flexWrap: 'wrap' }]}>
                {lifts.map((e) => (
                  <Chip key={e.id} label={`+ ${e.name}`} selected={false} onPress={() => addExercise(e)} />
                ))}
              </View>
            </View>
          );
        })}
        <LabelRow label="Something else" style={{ marginTop: space.sm }} />
        <View style={styles.row}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="e.g. Landmine Press"
            placeholderTextColor={colors.placeholder}
            style={[styles.input, { flex: 1, fontSize: 16 }]}
          />
          <Button
            title="Add"
            disabled={!newName.trim()}
            onPress={() => {
              addExercise({ name: newName.trim(), equipment: newEquipment });
              setNewName('');
            }}
          />
        </View>
        <Segmented options={EQUIPMENT_OPTIONS} value={newEquipment} onChange={setNewEquipment} />
      </Card>
    </Screen>
  );
}

/** Workout types like "Leg day": rename, pick their lifts, add or delete. */
function WorkoutTypes() {
  const { settings, saveWorkoutType, removeWorkoutType } = useAppData();
  const [open, setOpen] = useState<string | null>(null);
  const all = [...settings.exercises, ...EXERCISE_LIBRARY.filter((l) => !settings.exercises.some((e) => e.id === l.id))];
  return (
    <Card>
      <Body muted>Pick one when you log, and its lifts are ready to tap. Today groups your lifts by these.</Body>
      {settings.workouts.map((t) => {
        const expanded = open === t.id;
        return (
          <View key={t.id} style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, gap: 8 }}>
            <Pressable onPress={() => setOpen(expanded ? null : t.id)} style={styles.between}>
              <View style={[styles.row, { flex: 1 }]}>
                <Ionicons name={expanded ? 'chevron-down' : 'chevron-forward'} size={16} color={colors.muted} />
                <Title size={16}>{withEmoji(t.name, typeEmoji(t))}</Title>
              </View>
              <Text style={{ color: colors.faint, fontSize: 12 }}>{t.liftIds.length} lifts</Text>
            </Pressable>
            {expanded && (
              <View style={{ gap: 8 }}>
                <TextInput
                  value={t.name}
                  onChangeText={(name) => saveWorkoutType({ ...t, name })}
                  style={[styles.input, { fontSize: 16 }]}
                  accessibilityLabel="Workout name"
                />
                <View style={[styles.row, { flexWrap: 'wrap' }]}>
                  {all.map((e) => {
                    const on = t.liftIds.includes(e.id);
                    return (
                      <Chip
                        key={e.id}
                        label={e.name}
                        selected={on}
                        onPress={() =>
                          saveWorkoutType({ ...t, liftIds: on ? t.liftIds.filter((x) => x !== e.id) : [...t.liftIds, e.id] })
                        }
                      />
                    );
                  })}
                </View>
                <Button small kind="danger" title={`Delete ${t.name}`} onPress={() => removeWorkoutType(t.id)} />
              </View>
            )}
          </View>
        );
      })}
      <Button
        small
        kind="secondary"
        title="+ New workout"
        onPress={() => {
          const id = `w${Date.now().toString(36)}`;
          saveWorkoutType({ id, name: 'New workout', liftIds: [] });
          setOpen(id);
        }}
      />
    </Card>
  );
}
