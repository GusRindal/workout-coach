import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { EXERCISE_LIBRARY } from '@/data/demoSeed';
import {
  EXPERIENCE_LABELS,
  Experience,
  ExerciseConfig,
  Goal,
  GOAL_LABELS,
  Phase,
} from '@/data/types';
import { Body, Button, Chip, Screen, styles } from '@/ui/components';
import { colors, radius, space } from '@/ui/theme';

// First-run setup: what the app does, three quick questions, which lifts to
// track, and Apple Health access. Five short steps, all skippable defaults.

const STEPS = 5;

function Option({
  title,
  detail,
  selected,
  onPress,
}: {
  title: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        padding: space.lg,
        borderRadius: radius.lg,
        borderWidth: 1.5,
        borderColor: selected ? colors.accent : colors.border,
        backgroundColor: selected ? colors.accentSoft : colors.card,
        gap: 2,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text }}>{title}</Text>
      {detail ? <Text style={{ fontSize: 13, color: colors.muted }}>{detail}</Text> : null}
    </Pressable>
  );
}

function Heading({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <View style={{ gap: 6, marginBottom: space.sm }}>
      <Text style={{ color: colors.accent, fontWeight: '800', fontSize: 12, letterSpacing: 1 }}>{kicker}</Text>
      <Text style={{ color: colors.text, fontWeight: '800', fontSize: 28, lineHeight: 33 }}>{title}</Text>
      {sub ? <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21 }}>{sub}</Text> : null}
    </View>
  );
}

export default function Onboarding() {
  const { settings, finishOnboarding } = useAppData();
  const [step, setStep] = useState(0);
  const [experience, setExperience] = useState<Experience>(settings.profile.experience);
  const [goal, setGoal] = useState<Goal>(settings.profile.goal);
  const [phase, setPhase] = useState<Phase>(
    settings.profile.phase === 'deload' || settings.profile.phase === 'injured' ? 'maintain' : settings.profile.phase
  );
  const [picked, setPicked] = useState<string[]>(settings.exercises.map((e) => e.id));
  const [demo, setDemo] = useState(true);

  // Library lifts plus any custom ones the user already had.
  const library: ExerciseConfig[] = [
    ...EXERCISE_LIBRARY,
    ...settings.exercises.filter((e) => !EXERCISE_LIBRARY.some((l) => l.id === e.id)),
  ];
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const finish = () => {
    const chosen = library
      .filter((e) => picked.includes(e.id))
      .map((e) => settings.exercises.find((s) => s.id === e.id) ?? e);
    finishOnboarding({ experience, goal, phase }, chosen, demo);
    router.replace('/');
  };

  return (
    <Screen>
      <View style={[styles.between, { marginTop: space.lg }]}>
        <Pressable
          onPress={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          style={{ opacity: step === 0 ? 0 : 1, padding: 4 }}
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.muted} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: STEPS }, (_, i) => (
            <View
              key={i}
              style={{
                width: i === step ? 22 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: i <= step ? colors.accent : colors.cardAlt,
              }}
            />
          ))}
        </View>
        <View style={{ width: 30 }} />
      </View>

      {step === 0 && (
        <>
          <View style={{ height: space.xl }} />
          <Heading
            kicker="WORKOUT COACH"
            title="Log your lifts in ten seconds. Get told what to lift next."
            sub="No logging during your workout, no social feed, no account."
          />
          {[
            ['watch-outline', 'Your watch notices the workout', 'Apple Health already knows when you trained.'],
            ['create-outline', 'You log just your top set', 'One prompt after the workout. Add more sets only if you want.'],
            ['flash-outline', 'It coaches your next session', 'Targets based on your own trend, effort and sleep.'],
          ].map(([iconName, title, detail]) => (
            <View key={title} style={[styles.row, { gap: space.md, paddingVertical: 6 }]}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: colors.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name={iconName as 'flash-outline'} size={20} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>{title}</Text>
                <Text style={{ color: colors.muted, fontSize: 14 }}>{detail}</Text>
              </View>
            </View>
          ))}
          <View style={{ height: space.lg }} />
          <Button title="Get started" onPress={() => setStep(1)} />
        </>
      )}

      {step === 1 && (
        <>
          <Heading
            kicker="1 OF 3"
            title="How long have you been lifting?"
            sub="Sets how fast the app expects you to progress until it has learned your own pace."
          />
          {(Object.keys(EXPERIENCE_LABELS) as Experience[]).map((e) => (
            <Option
              key={e}
              title={EXPERIENCE_LABELS[e]}
              detail={
                e === 'new'
                  ? 'Fast progress, often every session'
                  : e === 'some'
                    ? 'Steady progress, week to week'
                    : 'Slower progress, measured in months'
              }
              selected={experience === e}
              onPress={() => setExperience(e)}
            />
          ))}
          <Button title="Next" onPress={() => setStep(2)} />
        </>
      )}

      {step === 2 && (
        <>
          <Heading kicker="2 OF 3" title="What are you training for?" />
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {(Object.keys(GOAL_LABELS) as Goal[]).map((g) => (
              <Chip key={g} label={GOAL_LABELS[g]} selected={goal === g} onPress={() => setGoal(g)} />
            ))}
          </View>
          <Text style={[styles.sectionTitle, { marginTop: space.lg }]}>Right now you are</Text>
          {(
            [
              ['bulk', 'Bulking', 'Eating more. Expect faster progress.'],
              ['maintain', 'Maintaining', 'Eating about even. Normal progress.'],
              ['cut', 'Cutting', 'Eating less. Holding strength counts as a win.'],
            ] as [Phase, string, string][]
          ).map(([p, title, detail]) => (
            <Option key={p} title={title} detail={detail} selected={phase === p} onPress={() => setPhase(p)} />
          ))}
          <Body muted>You can change this any time, including deload weeks and injuries.</Body>
          <Button title="Next" onPress={() => setStep(3)} />
        </>
      )}

      {step === 3 && (
        <>
          <Heading
            kicker="3 OF 3"
            title="Which lifts do you want to track?"
            sub="Pick your main lifts. Each one logs just the top set unless you change it in Settings."
          />
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {library.map((e) => (
              <Chip key={e.id} label={e.name} selected={picked.includes(e.id)} onPress={() => toggle(e.id)} />
            ))}
          </View>
          <Button title={`Next (${picked.length} lifts)`} onPress={() => setStep(4)} disabled={picked.length === 0} />
        </>
      )}

      {step === 4 && (
        <>
          <Heading
            kicker="LAST STEP"
            title="Connect Apple Health"
            sub="Workout Coach reads your workouts, sleep, HRV and resting heart rate. Your lifts stay on your device."
          />
          <View
            style={{
              backgroundColor: colors.card,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              padding: space.lg,
              gap: space.sm,
            }}
          >
            {['Workouts', 'Sleep', 'Heart rate variability', 'Resting heart rate'].map((t) => (
              <View key={t} style={styles.between}>
                <Text style={{ color: colors.text, fontSize: 15 }}>{t}</Text>
                <Ionicons name="checkmark-circle" size={20} color={colors.good} />
              </View>
            ))}
          </View>
          <Body muted>
            In the browser there is no Apple Health, so the app uses demo workouts and recovery data instead.
          </Body>
          <Pressable onPress={() => setDemo((d) => !d)} style={[styles.row, { paddingVertical: 6 }]}>
            <Ionicons name={demo ? 'checkbox' : 'square-outline'} size={22} color={demo ? colors.accent : colors.muted} />
            <Text style={{ color: colors.text, fontSize: 15, flex: 1 }}>Start with 8 weeks of demo lifting history</Text>
          </Pressable>
          <Button title="Connect and finish" onPress={finish} />
          <Text style={{ color: colors.faint, fontSize: 12, lineHeight: 17 }}>
            Coaching suggestions are general training guidance, not medical advice. Stop if something hurts.
          </Text>
        </>
      )}
    </Screen>
  );
}
