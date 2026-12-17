import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View } from 'react-native';
import { logsToCsv, useAppData } from '@/data/AppData';
import {
  DEPTH_LABELS,
  EXPERIENCE_LABELS,
  Experience,
  Goal,
  GOAL_LABELS,
  LogDepth,
  Phase,
  PHASE_LABELS,
} from '@/data/types';
import { Body, Button, Card, Chip, Screen, SectionTitle, Segmented, styles, Title } from '@/ui/components';
import { colors } from '@/ui/theme';

const DEPTH_OPTIONS = (Object.keys(DEPTH_LABELS) as LogDepth[]).map((value) => ({ value, label: DEPTH_LABELS[value] }));

function downloadCsv(csv: string) {
  if (Platform.OS !== 'web') return false;
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `workout-coach-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  return true;
}

export default function SettingsScreen() {
  const {
    settings,
    logs,
    updateExercise,
    addExercise,
    removeExercise,
    updateProfile,
    resetDemoData,
    simulateWorkout,
    toggleBadNight,
    recovery,
    replayOnboarding,
    healthSourceName,
  } = useAppData();
  const { profile } = settings;
  const [newName, setNewName] = useState('');
  const [newBarbell, setNewBarbell] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const [exported, setExported] = useState('');

  return (
    <Screen>
      <SectionTitle>Training phase</SectionTitle>
      <Card>
        <Body muted>Changes what the coach expects. Holding strength on a cut counts as a win.</Body>
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          {(Object.keys(PHASE_LABELS) as Phase[]).map((p) => (
            <Chip key={p} label={PHASE_LABELS[p]} selected={profile.phase === p} onPress={() => updateProfile({ phase: p })} />
          ))}
        </View>
      </Card>

      <SectionTitle>About you</SectionTitle>
      <Card>
        <Text style={styles.fieldLabel}>Lifting for</Text>
        <Segmented
          options={(Object.keys(EXPERIENCE_LABELS) as Experience[]).map((v) => ({ value: v, label: EXPERIENCE_LABELS[v] }))}
          value={profile.experience}
          onChange={(experience) => updateProfile({ experience })}
        />
        <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Goal</Text>
        <Segmented
          options={(Object.keys(GOAL_LABELS) as Goal[]).map((v) => ({ value: v, label: GOAL_LABELS[v] }))}
          value={profile.goal}
          onChange={(goal) => updateProfile({ goal })}
        />
      </Card>

      <SectionTitle>Lifts</SectionTitle>
      <Body muted>Pick how much to log for each lift. Top set is the quickest.</Body>
      {settings.exercises.map((ex) => (
        <Card key={ex.id}>
          <View style={styles.between}>
            <Title size={16}>{ex.name}</Title>
            <Pressable onPress={() => removeExercise(ex.id)} accessibilityLabel={`Remove ${ex.name}`}>
              <Text style={{ color: colors.danger, fontSize: 13 }}>Remove</Text>
            </Pressable>
          </View>
          <Segmented options={DEPTH_OPTIONS} value={ex.depth} onChange={(depth) => updateExercise({ ...ex, depth })} />
          <Text style={[styles.fieldLabel, { marginTop: 4 }]}>Weight jump when progressing</Text>
          <Segmented
            options={['2.5', '5', '10'].map((v) => ({ value: v, label: `${v} lb` }))}
            value={String(ex.increment)}
            onChange={(v) => updateExercise({ ...ex, increment: parseFloat(v) })}
          />
          <Pressable onPress={() => updateExercise({ ...ex, barbell: !ex.barbell })} style={[styles.row, { paddingTop: 4 }]}>
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 4,
                borderWidth: 1.5,
                borderColor: ex.barbell ? colors.accent : colors.faint,
                backgroundColor: ex.barbell ? colors.accent : 'transparent',
              }}
            />
            <Text style={{ color: colors.text, fontSize: 14 }}>Barbell lift (show plates per side)</Text>
          </Pressable>
        </Card>
      ))}

      <Card>
        <Text style={styles.fieldLabel}>Add a lift</Text>
        <View style={styles.row}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="e.g. Front Squat"
            placeholderTextColor={colors.placeholder}
            style={[styles.input, { flex: 1, fontSize: 16 }]}
          />
          <Button
            title="Add"
            disabled={!newName.trim()}
            onPress={() => {
              addExercise(newName.trim(), newBarbell);
              setNewName('');
            }}
          />
        </View>
        <Pressable onPress={() => setNewBarbell((b) => !b)} style={styles.row}>
          <View
            style={{
              width: 18,
              height: 18,
              borderRadius: 4,
              borderWidth: 1.5,
              borderColor: newBarbell ? colors.accent : colors.faint,
              backgroundColor: newBarbell ? colors.accent : 'transparent',
            }}
          />
          <Text style={{ color: colors.text, fontSize: 14 }}>Barbell lift</Text>
        </Pressable>
      </Card>

      <SectionTitle>Your data</SectionTitle>
      <Card>
        <Body>Health data: {healthSourceName}</Body>
        <Body muted>Your lifts are stored only on this device. No account, no server.</Body>
        <Button
          title="Export all lifts as CSV"
          kind="secondary"
          onPress={() => {
            const ok = downloadCsv(logsToCsv(logs, settings.exercises));
            setExported(ok ? 'Downloaded.' : 'Export on iPhone comes with the share sheet.');
          }}
        />
        {exported ? <Body muted>{exported}</Body> : null}
      </Card>

      <SectionTitle>Testing in the browser</SectionTitle>
      <Card>
        <Body muted>Pretend your Apple Watch just finished a strength workout, the way the iPhone notification will.</Body>
        <Button
          title="Simulate a workout finishing"
          onPress={() => {
            simulateWorkout();
            router.navigate('/');
          }}
        />
        <Button
          title={(recovery[recovery.length - 1]?.sleepHours ?? 8) < 6 ? 'Make last night a normal night' : 'Simulate a bad night of sleep'}
          kind="secondary"
          onPress={toggleBadNight}
        />
        <Button title="Run setup again" kind="secondary" onPress={replayOnboarding} />
        <Button
          title={confirmReset ? 'Tap again to replace all lifts with demo data' : 'Reset demo data'}
          kind="danger"
          onPress={() => {
            if (!confirmReset) return setConfirmReset(true);
            setConfirmReset(false);
            resetDemoData();
          }}
        />
      </Card>

      <Text style={{ color: colors.faint, fontSize: 12, lineHeight: 17, marginTop: 8 }}>
        Coaching suggestions are general training guidance, not medical advice. Weight jumps are capped at 10% per
        session. Stop if something hurts.
      </Text>
    </Screen>
  );
}
