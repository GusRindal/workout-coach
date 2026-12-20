import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { logsToCsv, useAppData } from '@/data/AppData';
import {
  CALORIE_RANGE,
  EXPERIENCE_LABELS,
  Experience,
  calorieMeaning,
  formatCalories,
  Goal,
  GOAL_LABELS,
} from '@/data/types';
import { isPhone } from '@/system/phone';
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
  Segmented,
  Slider,
  styles,
  Title,
} from '@/ui/components';
import { colors, space, THEMES } from '@/ui/theme';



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
    updateProfile,
    setCalorieBalance,
    setAutoCalories,
    calorieEstimate,
    setSpecialWeek,
    eraseAllLogs,
    replayOnboarding,
    healthSourceName,
  } = useAppData();
  const { profile } = settings;
  const [confirmReset, setConfirmReset] = useState(false);
  const [exported, setExported] = useState('');
  const [bodyWeight, setBodyWeight] = useState(profile.bodyWeight ? String(profile.bodyWeight) : '');
  const g = profile.weeklyGoals ?? {};
  const goalSummary =
    [g.sessions && `${g.sessions} sessions`, g.miles && `${g.miles} mi`, g.activeKcal && `${g.activeKcal} kcal`].filter(Boolean).join(' · ') ||
    'Using your usual week';
  const special = profile.phase === 'deload' || profile.phase === 'injured' ? profile.phase : 'normal';

  return (
    <Screen>
      <Card style={{ paddingVertical: 4, gap: 0 }}>
        {(
          [
            [
              'barbell',
              'Lifts and workouts',
              `${settings.exercises.length} ${settings.exercises.length === 1 ? 'lift' : 'lifts'} · ${settings.workouts.length} workout types`,
              '/lifts',
            ],
            ['flag', 'Weekly goals', goalSummary, '/share/week'],
            ['color-palette', 'Appearance', THEMES.find((t) => t.id === (settings.theme ?? 'volt'))?.name ?? 'Volt', '/appearance'],
          ] as const
        ).map(([icon, title, detail, href], i) => (
          <Pressable
            key={href}
            onPress={() => router.push(href)}
            style={({ pressed }) => [
              styles.row,
              {
                gap: space.md,
                paddingVertical: 12,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: colors.border,
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Ionicons name={icon} size={20} color={colors.accent} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{title}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }} numberOfLines={1}>
                {detail}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.faint} />
          </Pressable>
        ))}
      </Card>

      <SectionTitle>This week</SectionTitle>
      <Card>
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          {(
            [
              ['normal', 'Normal training'],
              ['deload', 'Deload week'],
              ['injured', 'Working around an injury'],
            ] as const
          ).map(([k, label]) => (
            <Chip key={k} label={label} selected={special === k} onPress={() => setSpecialWeek(k)} />
          ))}
        </View>
      </Card>

      <View style={[styles.row, { gap: 4 }]}>
        <SectionTitle>Eating</SectionTitle>
        <View style={{ marginTop: 8 }}>
          <InfoButton topic="calories" size={14} />
        </View>
      </View>
      <Card>
        <Title size={20}>{formatCalories(profile.calorieBalance)}</Title>
        <Body muted>
          {calorieMeaning(profile.calorieBalance)}
        </Body>
        <Slider
          value={profile.calorieBalance}
          min={CALORIE_RANGE.min}
          max={CALORIE_RANGE.max}
          step={CALORIE_RANGE.step}
          onChange={setCalorieBalance}
          accessibilityLabel="Calories a day above or below maintenance"
        />
        <View style={styles.between}>
          <Text style={{ color: colors.faint, fontSize: 12 }}>Deficit</Text>
          <Text style={{ color: colors.faint, fontSize: 12 }}>Even</Text>
          <Text style={{ color: colors.faint, fontSize: 12 }}>Surplus</Text>
        </View>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: profile.autoCalories, disabled: !calorieEstimate }}
          disabled={!calorieEstimate}
          onPress={() => setAutoCalories(!profile.autoCalories)}
          style={[styles.row, { paddingTop: 6, opacity: calorieEstimate ? 1 : 0.5 }]}
        >
          <Ionicons
            name={profile.autoCalories ? 'checkbox' : 'square-outline'}
            size={22}
            color={profile.autoCalories ? colors.accent : colors.muted}
          />
          <Text style={{ color: colors.text, fontSize: 15, flex: 1 }}>Set from Apple Health</Text>
        </Pressable>
        <Body muted>
          {calorieEstimate
            ? `Last ${calorieEstimate.days} days with food logged: about ${calorieEstimate.avgEaten.toLocaleString()} kcal eaten and ${calorieEstimate.avgBurned.toLocaleString()} burned a day, so ${formatCalories(calorieEstimate.kcal) === 'Even' ? 'about even' : formatCalories(calorieEstimate.kcal)}.`
            : 'Needs calories logged on at least 4 of the last 7 days in a food app that saves to Apple Health.'}
        </Body>
      </Card>

      <SectionTitle>About you</SectionTitle>
      <Card>
        <LabelRow label="Lifting for" />
        <Segmented
          options={(Object.keys(EXPERIENCE_LABELS) as Experience[]).map((v) => ({ value: v, label: EXPERIENCE_LABELS[v] }))}
          value={profile.experience}
          onChange={(experience) => updateProfile({ experience })}
        />
        <LabelRow label="Goal" style={{ marginTop: 8 }} />
        <Segmented
          options={(Object.keys(GOAL_LABELS) as Goal[]).map((v) => ({ value: v, label: GOAL_LABELS[v] }))}
          value={profile.goal}
          onChange={(goal) => updateProfile({ goal })}
        />
        <View style={{ marginTop: 8 }}>
          <NumberField
            label="Body weight (lb)"
            value={bodyWeight}
            placeholder="e.g. 180"
            onChange={(v) => {
              setBodyWeight(v);
              const n = parseFloat(v);
              updateProfile({ bodyWeight: n > 0 ? n : undefined });
            }}
          />
        </View>

      </Card>

      <SectionTitle>Your data</SectionTitle>
      <Card>
        <Body>Health data: {healthSourceName}</Body>
        <Body muted>Your lifts are stored only on this device. No account, no server.</Body>
        {isPhone ? <Body muted>To change what the app can read, open the Health app, tap your picture, then Apps under Privacy, then Workout Coach.</Body> : null}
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

      <SectionTitle>Reset</SectionTitle>
      <Card>
        <Button title="Run setup again" kind="secondary" onPress={replayOnboarding} />
        <Button
          title={confirmReset ? 'Tap again to delete every logged lift' : 'Erase all logged lifts'}
          kind="danger"
          onPress={() => {
            if (!confirmReset) return setConfirmReset(true);
            setConfirmReset(false);
            eraseAllLogs();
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
