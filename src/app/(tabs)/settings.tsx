import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { DEPTH_LABELS, LogDepth } from '@/data/types';
import { Body, Button, Card, Screen, SectionTitle, Segmented, styles } from '@/ui/components';
import { colors } from '@/ui/theme';

const DEPTH_OPTIONS = (Object.keys(DEPTH_LABELS) as LogDepth[]).map((value) => ({ value, label: DEPTH_LABELS[value] }));

// Per-exercise logging depth and weight increment, plus data source info.
export default function SettingsScreen() {
  const { settings, updateExercise, addExercise, removeExercise, resetDemoData, healthSourceName } = useAppData();
  const [newName, setNewName] = useState('');

  return (
    <Screen>
      <SectionTitle>Exercises</SectionTitle>
      <Body muted>Pick how much you want to log for each lift. Top set is the quickest.</Body>
      {settings.exercises.map((ex) => (
        <Card key={ex.id}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{ex.name}</Text>
            <Pressable onPress={() => removeExercise(ex.id)}>
              <Text style={{ color: colors.danger, fontSize: 13 }}>Remove</Text>
            </Pressable>
          </View>
          <Segmented options={DEPTH_OPTIONS} value={ex.depth} onChange={(depth) => updateExercise({ ...ex, depth })} />
          <Text style={{ fontSize: 13, color: colors.muted, marginTop: 4 }}>Weight jump when progressing</Text>
          <View>
            <Segmented
              options={['2.5', '5', '10'].map((v) => ({ value: v, label: `${v} lb` }))}
              value={String(ex.increment)}
              onChange={(v) => updateExercise({ ...ex, increment: parseFloat(v) })}
            />
          </View>
        </Card>
      ))}

      <Card>
        <Text style={{ fontSize: 13, color: colors.muted }}>Add an exercise</Text>
        <View style={styles.row}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="e.g. Barbell Row"
            placeholderTextColor="#A0A6B0"
            style={[styles.input, { flex: 1 }]}
          />
          <Button
            title="Add"
            disabled={!newName.trim()}
            onPress={() => {
              addExercise(newName.trim());
              setNewName('');
            }}
          />
        </View>
      </Card>

      <SectionTitle>Data</SectionTitle>
      <Card>
        <Body>Health data source: {healthSourceName}</Body>
        <Body muted>On iPhone this will read your real workouts, sleep and heart data from Apple Health.</Body>
        <Button title="Reset demo data" kind="danger" onPress={() => resetDemoData()} />
      </Card>
    </Screen>
  );
}
