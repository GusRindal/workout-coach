import { useState } from 'react';
import { Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { WeeklyGoals } from '@/data/types';
import { activityRings, Ring } from '@/logic/rings';
import { weekStory } from '@/logic/story';
import { Body, Card, CountUp, NumberField, Screen, styles, Title } from '@/ui/components';
import { colors, copy, radius, shape, space } from '@/ui/theme';

// A story-shaped (9:16) recap of the last 7 days, in the current theme's
// colors, with your weekly goals. Screenshot it to share. Goals typed in below
// also set the rings on Today.

const short = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`);

export default function WeekStoryScreen() {
  const { logs, settings, workouts, recovery, activity, updateProfile } = useAppData();
  const [now] = useState(() => Date.now());
  const goals = settings.profile.weeklyGoals ?? {};
  const s = weekStory(logs, settings.exercises, settings.profile, workouts, recovery, now);
  const rings = activityRings(workouts, logs, settings.workouts, activity, now, goals);
  const [text, setText] = useState<Record<keyof WeeklyGoals, string>>({
    sessions: goals.sessions ? String(goals.sessions) : '',
    miles: goals.miles ? String(goals.miles) : '',
    activeKcal: goals.activeKcal ? String(goals.activeKcal) : '',
  });
  const setGoal = (key: keyof WeeklyGoals, v: string) => {
    setText((t) => ({ ...t, [key]: v }));
    const n = parseFloat(v);
    updateProfile({ weeklyGoals: { ...goals, [key]: n > 0 ? n : undefined } });
  };

  const end = new Date(now);
  const start = new Date(now - 6 * 86400000);
  const range = `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })}`;
  const goalRows: [string, Ring, string, (v: number) => string][] = [
    ['Lifting', rings.lifting, 'sessions', (v) => `${v}`],
    ['Running', rings.running, 'mi', (v) => `${v}`],
    ['Activity', rings.activity, 'kcal', short],
  ];
  const tiles: [string, number, string][] = [
    ['Sets', s.sets, ''],
    ['Records', s.prs, ''],
    ['Cardio', s.cardioMin, 'min'],
    [copy('readiness'), s.avgReadiness ?? 0, 'avg'],
  ];
  const colorOf = [colors.accent, colors.info, colors.good];

  return (
    <Screen>
      <Body muted>Screenshot the card to share it to your story.</Body>
      <View
        style={{
          width: 300,
          aspectRatio: 9 / 16,
          alignSelf: 'center',
          borderRadius: Math.max(radius.lg, 6),
          overflow: 'hidden',
          backgroundColor: colors.card,
          borderWidth: 2,
          borderColor: colors.accent,
          padding: 22,
          justifyContent: 'space-between',
        }}
      >
        <View style={{ gap: 4 }}>
          <Text style={{ color: colors.accent, fontWeight: '900', letterSpacing: 1.5, fontSize: 12 }}>MY WEEK</Text>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: 30, fontStyle: shape.italicTitles ? 'italic' : 'normal' }}>
            {range}
          </Text>
          {s.topLift && (
            <Text style={{ color: colors.good, fontWeight: '800', fontSize: 16 }}>
              {s.topLift.name} +{s.topLift.gainLb} lb
            </Text>
          )}
        </View>
        <View style={{ gap: 12 }}>
          {goalRows.map(([label, r, unit, fmt], i) => (
            <View key={label} style={{ gap: 4 }}>
              <View style={[styles.between, { alignItems: 'flex-end' }]}>
                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>{label.toUpperCase()}</Text>
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '900' }}>
                  {fmt(r.value)}
                  <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>
                    {' '}
                    / {fmt(r.goal)} {unit}
                  </Text>
                  {r.fraction >= 1 ? ' ✓' : ''}
                </Text>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.cardAlt, overflow: 'hidden' }}>
                <View style={{ width: `${Math.min(1, r.fraction) * 100}%`, height: 8, borderRadius: 4, backgroundColor: colorOf[i] }} />
              </View>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
          {tiles.map(([label, value, unit]) => (
            <View key={label} style={{ width: '50%' }}>
              <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>{label.toUpperCase()}</Text>
              <Text style={{ color: colors.text }}>
                <CountUp value={value} style={{ color: colors.text, fontSize: 28, fontWeight: '900' }} />
                {unit ? <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '700' }}> {unit}</Text> : null}
              </Text>
            </View>
          ))}
        </View>
        <Text style={{ color: colors.faint, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>WORKOUT COACH</Text>
      </View>

      <Card>
        <Title size={16}>Weekly goals</Title>
        <Body muted>Leave one blank to use your usual week. These also fill the rings on Today.</Body>
        <View style={[styles.row, { gap: space.sm, alignItems: 'flex-start' }]}>
          <NumberField
            label="Sessions"
            value={text.sessions}
            placeholder={`${rings.lifting.usual}`}
            onChange={(v) => setGoal('sessions', v)}
          />
          <NumberField label="Run miles" value={text.miles} placeholder={`${rings.running.usual}`} onChange={(v) => setGoal('miles', v)} />
          <NumberField
            label="Active kcal"
            value={text.activeKcal}
            placeholder={`${rings.activity.usual}`}
            onChange={(v) => setGoal('activeKcal', v)}
          />
        </View>
      </Card>
    </Screen>
  );
}
