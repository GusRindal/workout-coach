import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { ActivityIndicator, Alert, Platform, Pressable, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { ExerciseConfig, formatWeight, loadOffset, phasePill } from '@/data/types';
import { dayTodo, pastDayKeys } from '@/logic/catchup';
import { dueHeadline, dueLifts } from '@/logic/due';
import { weekActivity } from '@/logic/energy';
import { buildFeed } from '@/logic/feed';
import { historyFor, suggestNextTopSet } from '@/logic/progression';
import { readiness } from '@/logic/readiness';
import { startOfWeek, weeklyRecap } from '@/logic/records';
import { activityRings } from '@/logic/rings';
import { liftInsight } from '@/logic/trend';
import {
  ActivityRings,
  Body,
  Button,
  Card,
  InfoButton,
  Pill,
  ScoreRing,
  Screen,
  SectionTitle,
  Squish,
  Stat,
  styles,
  SwipeRow,
  Title,
} from '@/ui/components';
import { FeedRow } from '@/ui/Feed';
import { MonthCalendar } from '@/ui/MonthCalendar';
import { liftEmoji, typeEmoji, withEmoji } from '@/ui/emoji';
import { STATUS_PILL } from '@/ui/status';
import { colors, copy, localDateKey, radius, space } from '@/ui/theme';

/** "1.2k", "850", "21.3" */
const short = (v: number) => (v >= 10000 ? `${Math.round(v / 1000)}k` : v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`);

// Today: the day's suggestion, quick logging, what's due, the last 7 days,
// recent workouts and your focused lifts grouped by workout type.
export default function TodayScreen() {
  const { loading, workouts, logs, recovery, settings, activity, updateExercise, removeExercise } = useAppData();
  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />;

  const { profile } = settings;
  const offsetOf = (id: string) => loadOffset(settings.exercises.find((e) => e.id === id), profile);
  const ready = readiness(recovery, workouts);
  const due = dueLifts(settings.exercises, logs);
  const dueTitle = dueHeadline(due);
  const loggedIds = new Set(logs.map((l) => l.workoutId));
  const catchUp = pastDayKeys().reduce((a, d) => a + dayTodo(d, recovery, workouts, loggedIds).count, 0);
  const feed = buildFeed(workouts, logs, settings.workouts);
  const rings = activityRings(workouts, logs, settings.workouts, activity, undefined, profile.weeklyGoals);
  const recap = weeklyRecap(logs, new Date(), workouts, offsetOf);
  const nowIso = new Date().toISOString();
  const act = weekActivity(activity, localDateKey(nowIso), localDateKey(startOfWeek(new Date()).toISOString()));

  // "goal 4" when you set one, "usual 3" when the ring uses your normal week.
  const vs = (r: { goal: number; custom: boolean }, text: string) => `${r.custom ? 'goal' : 'usual'} ${text}`;
  const ringRows: { label: string; value: string; usual: string; fraction: number; color: string }[] = [
    { label: 'Lifting', value: `${rings.lifting.value} sessions`, usual: vs(rings.lifting, `${rings.lifting.goal}`), fraction: rings.lifting.fraction, color: colors.accent },
    { label: 'Running', value: `${rings.running.value} mi`, usual: vs(rings.running, `${rings.running.goal} mi`), fraction: rings.running.fraction, color: colors.info },
    { label: 'Activity', value: `${short(rings.activity.value)} kcal`, usual: vs(rings.activity, short(rings.activity.goal)), fraction: rings.activity.fraction, color: colors.good },
  ];
  const anyCustom = rings.lifting.custom || rings.running.custom || rings.activity.custom;

  const why = ready.reasons.length ? `Biggest hit: ${ready.reasons[0]}.` : 'Sleep, HRV and recent training look normal.';
  const call =
    profile.phase === 'deload'
      ? { title: 'Go light today', color: colors.info, text: 'Deload week: about 10% lighter.' }
      : profile.phase === 'injured'
        ? { title: 'Train around it', color: colors.info, text: 'No targets this week. Stay pain-free.' }
        : ready.status === 'low'
          ? { title: 'Repeat your last weights', color: colors.danger, text: `${why} No jumps today.` }
          : ready.status === 'moderate'
            ? { title: 'Take it a bit easier', color: colors.warn, text: `${why} Reps yes, added weight no.` }
            : ready.status === 'unknown'
              ? { title: 'Go for your targets', color: colors.good, text: 'Not enough sleep and HRV data yet. Go by feel.' }
              : { title: 'Go for your targets', color: colors.good, text: why };

  // Small facts under the rings (these used to be their own tiles and cards).
  const extras: [keyof typeof Ionicons.glyphMap, string][] = [
    ['flame', `${recap.weekStreak}-week workout streak`],
    ['medal', `${recap.prsThisMonth} ${recap.prsThisMonth === 1 ? 'PR' : 'PRs'} this month`],
  ];
  if (act.today?.steps != null) extras.push(['footsteps', `${act.today.steps.toLocaleString()} steps today`]);

  // Focused lifts, grouped under the first workout type that includes them.
  const focused = settings.exercises.filter((e) => e.focused);
  const groups: { name: string; emoji: string; lifts: ExerciseConfig[] }[] = [];
  const placed = new Set<string>();
  for (const t of settings.workouts) {
    const lifts = t.liftIds.map((id) => focused.find((e) => e.id === id)).filter((e): e is ExerciseConfig => !!e && !placed.has(e.id));
    lifts.forEach((e) => placed.add(e.id));
    if (lifts.length) groups.push({ name: t.name, emoji: typeEmoji(t), lifts });
  }
  const rest = focused.filter((e) => !placed.has(e.id));
  if (rest.length) groups.push({ name: 'Other', emoji: '', lifts: rest });

  const liftMenu = (ex: ExerciseConfig) => {
    const hide = () => updateExercise({ ...ex, focused: false });
    if (Platform.OS === 'web') return hide();
    Alert.alert(ex.name, undefined, [
      { text: 'Hide from Today', onPress: hide },
      { text: 'Stop tracking (keeps history)', style: 'destructive', onPress: () => removeExercise(ex.id) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <Screen>
      <Card>
        <View style={styles.between}>
          <View style={[styles.row, { gap: 4 }]}>
            <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }}>{copy('suggestion')}</Text>
          </View>
          <Pill text={phasePill(profile)} tone="neutral" />
        </View>
        <View style={[styles.row, { gap: space.lg, alignItems: 'center' }]}>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <ScoreRing score={ready.status === 'unknown' ? 0 : ready.score} color={call.color} />
            <View style={[styles.row, { gap: 3 }]}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>{copy('readiness').toUpperCase()}</Text>
              <InfoButton topic="readiness" size={13} />
            </View>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <Title size={22}>{call.title}</Title>
            <Body muted>{call.text}</Body>
          </View>
        </View>
        <View style={[styles.row, { gap: space.lg, marginTop: 4, flexWrap: 'wrap' }]}>
          <Stat
            label="Last night"
            value={`${ready.sleepHours ?? '–'}`}
            unit="h"
            sub={ready.sleepBase != null ? `usual ${ready.sleepBase}` : undefined}
            subTone="muted"
          />
          <Stat
            label="HRV"
            value={`${ready.hrv ?? '–'}`}
            unit="ms"
           
            sub={ready.hrvBase != null ? `usual ${ready.hrvBase}` : undefined}
            subTone="muted"
          />
          <Stat
            label="Resting HR"
            value={`${ready.rhr ?? '–'}`}
            unit="bpm"
            sub={ready.rhrBase != null ? `usual ${ready.rhrBase}` : undefined}
            subTone="muted"
          />
          <Stat
            label="Last 36 h"
            value={`${ready.loadMin}`}
            unit="min"
            sub={ready.loadBase != null ? `usual ${ready.loadBase}` : undefined}
            subTone="muted"
          />
        </View>
      </Card>

      {/* One button: today, or the catch-up list when older days are missing something. */}
      <View>
        <Button title="Log a workout" onPress={() => router.push(catchUp ? '/catchup' : '/day')} />
        {catchUp > 0 && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: 10,
              top: -8,
              minWidth: 22,
              height: 22,
              borderRadius: 11,
              paddingHorizontal: 6,
              backgroundColor: colors.danger,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 2,
              borderColor: colors.bg,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 11, fontWeight: '900' }}>{catchUp}</Text>
          </View>
        )}
        {catchUp > 0 && (
          <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 6 }}>
            {catchUp} {catchUp === 1 ? 'thing' : 'things'} from the past week to fill in
          </Text>
        )}
      </View>

      {due.length > 0 && (
        <Card style={{ borderColor: colors.accent, borderWidth: 1.5 }}>
          <View style={styles.between}>
            <View style={[styles.row, { gap: 6 }]}>
              <Ionicons name="alarm" size={20} color={colors.accent} />
              <Title size={18}>{`Due for ${dueTitle}`}</Title>
            </View>
          </View>
          {due.map((d) => (
            <View key={d.exercise.id} style={styles.between}>
              <Text style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>{d.exercise.name}</Text>
              <Text style={{ color: d.score >= 1.5 ? colors.warn : colors.muted, fontSize: 13 }}>{Math.round(d.daysSince)} days ago</Text>
            </View>
          ))}
        </Card>
      )}

      <Card>
        <View style={styles.between}>
          <View style={[styles.row, { gap: 4 }]}>
            <Title size={16}>Last 7 days</Title>
            <InfoButton topic="rings" size={15} />
          </View>
          {settings.extras.story && <Button small kind="secondary" title="Week story" onPress={() => router.push('/share/week')} />}
        </View>
        <View style={[styles.row, { gap: space.lg }]}>
          <ActivityRings rings={ringRows.map((r) => ({ fraction: r.fraction, color: r.color }))} />
          <View style={{ flex: 1, gap: 8 }}>
            {ringRows.map((r) => (
              <View key={r.label}>
                <View style={[styles.row, { gap: 6 }]}>
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: r.color }} />
                  <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>{r.label.toUpperCase()}</Text>
                  {r.fraction >= 1 && <Ionicons name="checkmark-circle" size={14} color={r.color} />}
                  {r.fraction >= 2 && <Text style={{ color: r.color, fontSize: 11, fontWeight: '900' }}>×{Math.floor(r.fraction)}</Text>}
                </View>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>{r.value}</Text>
                <Text style={{ color: colors.faint, fontSize: 11 }}>{r.usual}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={[styles.row, { gap: space.md, flexWrap: 'wrap' }]}>
          {extras.map(([icon, text]) => (
            <View key={text} style={[styles.row, { gap: 4 }]}>
              <Ionicons name={icon} size={14} color={colors.muted} />
              <Text style={{ color: colors.text, fontSize: 13, fontWeight: '600' }}>{text}</Text>
            </View>
          ))}
        </View>
        <View style={styles.between}>
          <Text style={{ color: colors.faint, fontSize: 11, flex: 1 }}>
            {anyCustom ? 'Goal = what you set. ' : ''}Usual = your average week over the past 12 months.
          </Text>
          <Pressable onPress={() => router.push('/share/week')} hitSlop={8}>
            <Text style={{ color: colors.accent, fontSize: 12, fontWeight: '700' }}>Set goals</Text>
          </Pressable>
        </View>
      </Card>

      <MonthCalendar feed={feed} types={settings.workouts} />

      <View style={styles.between}>
        <SectionTitle>{copy('recent')}</SectionTitle>
        <Pressable onPress={() => router.push('/history')} hitSlop={8} style={{ marginTop: space.sm }}>
          <Text style={{ color: colors.accent, fontWeight: '700' }}>See all</Text>
        </Pressable>
      </View>
      <Card style={{ paddingVertical: 4 }}>
        {feed.slice(0, 3).map((item, i) => (
          <FeedRow key={item.id} item={item} first={i === 0} />
        ))}
        {feed.length === 0 && <Body muted>No workouts yet. They show up here when your watch records one.</Body>}
      </Card>

      <View style={styles.between}>
        <SectionTitle>{copy('lifts')}</SectionTitle>
        <Text style={{ color: colors.faint, fontSize: 11, marginTop: space.sm }}>swipe to hide</Text>
      </View>
      <Card style={{ paddingVertical: 4, paddingHorizontal: 0, gap: 0, overflow: 'hidden' }}>
        {groups.length === 0 && (
          <Text style={{ color: colors.muted, fontSize: 14, paddingHorizontal: space.lg, paddingTop: space.md }}>
            Pick the lifts you want to follow here. Each one shows your last set and what to aim for next.
          </Text>
        )}
        {groups.map((g) => (
          <View key={g.name}>
            <Text
              style={{
                color: colors.muted,
                fontSize: 11,
                fontWeight: '800',
                letterSpacing: 0.8,
                paddingHorizontal: space.lg,
                paddingTop: space.md,
                paddingBottom: 2,
              }}
            >
              {withEmoji(g.name.toUpperCase(), g.emoji)}
            </Text>
            {g.lifts.map((ex) => {
              const history = historyFor(logs, ex.id);
              const last = history[history.length - 1];
              const offset = loadOffset(ex, profile);
              const insight = liftInsight(history, profile, undefined, offset);
              const next = suggestNextTopSet(history, ex.increment, ready.status, profile.phase, { offset }).target;
              const pill = STATUS_PILL[insight.status];
              return (
                <SwipeRow key={ex.id} onDelete={() => updateExercise({ ...ex, focused: false })} deleteLabel="Hide">
                  <Pressable
                    onPress={() =>
                      last ? router.push('/progress') : router.push({ pathname: '/baseline', params: { exerciseId: ex.id } })
                    }
                    onLongPress={() => liftMenu(ex)}
                    style={{ paddingVertical: 10, paddingHorizontal: space.lg, gap: 4 }}
                  >
                    <View style={styles.between}>
                      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700', flexShrink: 1 }}>{withEmoji(ex.name, liftEmoji(ex.id, ex.category))}</Text>
                      {last && <Pill text={pill.text} tone={pill.tone} />}
                    </View>
                    <View style={styles.between}>
                      <Text style={{ color: last ? colors.muted : colors.accent, fontSize: 14 }}>
                        {last ? `Last ${formatWeight(last.topSet.weight, ex)} × ${last.topSet.reps}` : 'Add your starting numbers'}
                      </Text>
                      {next && (
                        <Text style={{ color: colors.accent, fontSize: 14, fontWeight: '700' }}>
                          Next {formatWeight(next.weight, ex)} × {next.reps}
                        </Text>
                      )}
                    </View>
                  </Pressable>
                </SwipeRow>
              );
            })}
          </View>
        ))}
        <Squish
          onPress={() => router.push('/lifts')}
          accessibilityLabel="Choose lifts for Today"
          style={{
            margin: space.md,
            paddingVertical: 14,
            borderRadius: radius.md,
            borderWidth: 1.5,
            borderStyle: 'dashed',
            borderColor: colors.faint,
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'row',
            gap: 6,
          }}
        >
          <Ionicons name="add-circle" size={22} color={colors.accent} />
          <Text style={{ color: colors.text, fontWeight: '700' }}>Choose lifts</Text>
        </Squish>
      </Card>
    </Screen>
  );
}
