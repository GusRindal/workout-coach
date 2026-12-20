import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { newId, useAppData } from '@/data/AppData';
import { isBodyweight, weightLabel } from '@/data/types';
import { Body, Button, Card, Chip, InfoButton, LabelRow, NumberField, Screen, styles, Title } from '@/ui/components';
import { toSet } from '@/ui/setInput';
import { space } from '@/ui/theme';

// Starting numbers for a lift, not tied to any workout. Gives a new lift a
// target right away instead of waiting for the first logged session.

const WHEN: { label: string; daysAgo: number }[] = [
  { label: 'Today', daysAgo: 0 },
  { label: '1 week ago', daysAgo: 7 },
  { label: '2 weeks ago', daysAgo: 14 },
  { label: '1 month ago', daysAgo: 30 },
  { label: '3 months ago', daysAgo: 91 },
];

export default function BaselineScreen() {
  const { exerciseId } = useLocalSearchParams<{ exerciseId?: string }>();
  const { settings, addLogs } = useAppData();
  const [liftId, setLiftId] = useState(exerciseId ?? settings.exercises[0]?.id);
  const [weight, setWeight] = useState('');
  const [reps, setReps] = useState('');
  const [daysAgo, setDaysAgo] = useState(0);

  const ex = settings.exercises.find((e) => e.id === liftId);
  const bw = ex ? isBodyweight(ex) : false;
  const set = toSet(weight || (bw ? '0' : ''), reps);

  const save = () => {
    if (!ex || !set) return;
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    d.setHours(12, 0, 0, 0);
    addLogs([
      { id: newId('base'), exerciseId: ex.id, date: d.toISOString(), topSet: set, extraSets: [], note: 'Starting numbers' },
    ]);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen>
      <Card>
        <View style={[styles.row, { gap: 6 }]}>
          <Title>Add starting numbers</Title>
          <InfoButton topic="baseline" />
        </View>
        <Body muted>
          A recent heavy set you are confident about. The app uses it as a starting point, so you get a target the next
          time you train.
        </Body>
      </Card>

      {!exerciseId && (
        <Card>
          <LabelRow label="Lift" />
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {settings.exercises.map((e) => (
              <Chip key={e.id} label={e.name} selected={e.id === liftId} onPress={() => setLiftId(e.id)} />
            ))}
          </View>
        </Card>
      )}

      {ex && (
        <Card>
          <Title size={16}>{ex.name}</Title>
          <View style={[styles.row, { alignItems: 'flex-end' }]}>
            <NumberField
              label={weightLabel(ex)}
              value={weight}
              onChange={setWeight}
              signed={bw}
              placeholder={bw ? '0' : ''}
              info={bw ? 'bodyweightLift' : undefined}
            />
            <NumberField label="Reps" value={reps} onChange={setReps} />
          </View>
          <LabelRow label="When" style={{ marginTop: space.sm }} />
          <View style={[styles.row, { flexWrap: 'wrap', gap: 6 }]}>
            {WHEN.map((w) => (
              <Chip key={w.label} label={w.label} selected={daysAgo === w.daysAgo} onPress={() => setDaysAgo(w.daysAgo)} />
            ))}
          </View>
        </Card>
      )}

      <Button title="Save" onPress={save} disabled={!ex || !set} />
    </Screen>
  );
}
