import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { health } from '@/health';
import { isPhone, requestNotificationPermission } from '@/system/phone';
import { EXERCISE_LIBRARY } from '@/data/liftLibrary';
import { ExerciseConfig, WorkoutType } from '@/data/types';
import { Body, Button, Chip, Screen, styles } from '@/ui/components';
import { colors, radius, space } from '@/ui/theme';

// First-run setup in two steps after the welcome: what you train (which picks
// a few lifts to follow), then Apple Health. Experience, goal and eating start
// at sensible defaults and live in Settings.

const STEPS = 3;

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
  const [picked, setPicked] = useState<string[]>(settings.exercises.map((e) => e.id));
  const [typeIds, setTypeIds] = useState<string[]>([]);
  const [connecting, setConnecting] = useState(false);

  // Library lifts plus any custom ones the user already had.
  const library: ExerciseConfig[] = [
    ...EXERCISE_LIBRARY,
    ...settings.exercises.filter((e) => !EXERCISE_LIBRARY.some((l) => l.id === e.id)),
  ];
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  // Picking a workout type also picks its main lift (or the big four for full body).
  const toggleType = (t: WorkoutType) => {
    const on = typeIds.includes(t.id);
    setTypeIds(on ? typeIds.filter((x) => x !== t.id) : [...typeIds, t.id]);
    const main = t.id === 'full' ? t.liftIds.slice(0, 4) : t.liftIds.slice(0, 1);
    if (!on) setPicked((p) => [...p, ...main.filter((id) => !p.includes(id))]);
  };
  const pickedTypes = settings.workouts.filter((t) => typeIds.includes(t.id));
  const nameOf = (id: string) => library.find((e) => e.id === id)?.name ?? id;

  const finish = async () => {
    if (isPhone) {
      setConnecting(true);
      try {
        // Shows Apple's Health permission sheet, then the notification prompt.
        await health.requestAccess();
        await requestNotificationPermission();
      } catch (e) {
        console.warn('Permission request failed', e);
      }
      setConnecting(false);
    }
    const chosen = library
      .filter((e) => picked.includes(e.id))
      .map((e) => settings.exercises.find((s) => s.id === e.id) ?? e);
    // Workout types picked here go first on the log screen.
    const order = [...pickedTypes, ...settings.workouts.filter((t) => !typeIds.includes(t.id))];
    finishOnboarding({}, chosen, order);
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
            title="Log your lifts in seconds. See what to lift next."
            sub="No logging during your workout, no social feed, no account."
          />
          {[
            ['watch-outline', 'Your watch notices the workout', 'Apple Health already knows when you trained.'],
            [
              'create-outline',
              'You log as much as you want',
              'One set in ten seconds, or every set. One prompt after the workout.',
            ],
            ['flash-outline', 'It suggests your next session', 'Targets based on your own trend, effort and sleep.'],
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
            kicker="1 OF 2"
            title="What do you usually train?"
            sub="Pick one or more. We'll follow the main lift of each on your Today screen."
          />
          <View style={[styles.row, { flexWrap: 'wrap' }]}>
            {settings.workouts.map((t) => (
              <Chip key={t.id} label={t.name} selected={typeIds.includes(t.id)} onPress={() => toggleType(t)} />
            ))}
          </View>
          {pickedTypes.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { marginTop: space.md }]}>Lifts to follow (tap to change)</Text>
              {pickedTypes.map((t) => (
                <View key={t.id} style={{ gap: 6 }}>
                  <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '700' }}>{t.name}</Text>
                  <View style={[styles.row, { flexWrap: 'wrap' }]}>
                    {t.liftIds.slice(0, 5).map((id) => (
                      <Chip key={id} label={nameOf(id)} selected={picked.includes(id)} onPress={() => toggle(id)} />
                    ))}
                  </View>
                </View>
              ))}
            </>
          )}
          <Body muted>Any other lift can be added right from the log screen. Experience, goal and eating are in Settings.</Body>
          <Button title={picked.length ? `Next (${picked.length} ${picked.length === 1 ? 'lift' : 'lifts'})` : 'Skip for now'} onPress={() => setStep(2)} />
        </>
      )}

      {step === 2 && (
        <>
          <Heading
            kicker="2 OF 2"
            title="Connect Apple Health"
            sub="Workout Coach reads your workouts, recovery and activity from Apple Health. Your lifts stay on your device."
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
            {[
              'Workouts (lifting and cardio)',
              'Sleep',
              'Heart rate variability',
              'Resting heart rate',
              'Body weight',
              'Steps and exercise minutes',
              'VO₂ max',
              'Calories burned and eaten',
            ].map((t) => (
              <View key={t} style={styles.between}>
                <Text style={{ color: colors.text, fontSize: 15 }}>{t}</Text>
                <Ionicons name="checkmark-circle" size={20} color={colors.good} />
              </View>
            ))}
          </View>
          <Body muted>
            {isPhone
              ? 'Next, Apple asks which data to share. Turn on all of them. Then allow notifications so the app can ask for your top set when a strength workout ends.'
              : 'In the browser there is no Apple Health, so the browser preview uses sample workouts and sleep instead. Your iPhone only ever shows your own data.'}
          </Body>
          <Button title={connecting ? 'Connecting…' : 'Connect and finish'} onPress={finish} disabled={connecting} />
          <Text style={{ color: colors.faint, fontSize: 12, lineHeight: 17 }}>
            Coaching suggestions are general training guidance, not medical advice. Stop if something hurts.
          </Text>
        </>
      )}
    </Screen>
  );
}
