import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { liftEmoji, withEmoji } from '@/ui/emoji';
import { CHART_RANGES, formatWeight, LiftLog, loadOffset } from '@/data/types';
import { liftMedals, runMedals } from '@/logic/efforts';
import { liftSets } from '@/logic/load';
import { estimatedOneRepMax, historyFor } from '@/logic/progression';
import { liftInsight } from '@/logic/trend';
import { buildCharts, ChartDef, pinnedChart } from '@/ui/chartCatalog';
import { ChartCard } from '@/ui/ChartCard';
import { Body, Button, Card, LineChart, Pill, Screen, Segmented, Stat, styles, Title } from '@/ui/components';
import { STATUS_PILL } from '@/ui/status';
import { colors, formatDay, radius, space } from '@/ui/theme';
import { useRunEfforts } from '@/ui/useRunEfforts';

// Progress: every chart and record in one tab, split into four sections so
// nothing needs much reading. A pinned chart stays on top.

type Section = 'lifts' | 'running' | 'recovery' | 'records';
const SECTIONS: { value: Section; label: string }[] = [
  { value: 'lifts', label: 'Lifts' },
  { value: 'running', label: 'Running' },
  { value: 'recovery', label: 'Health' },
  { value: 'records', label: 'Records' },
];
const IN: Record<Section, ChartDef['category'][]> = {
  lifts: ['Training'],
  running: ['Running'],
  recovery: ['Recovery', 'Cardio', 'Body'],
  records: [],
};

export default function ProgressScreen() {
  const { loading, logs, settings, setChartRange, workouts, recovery, activity, setPinnedChart, vo2Max } = useAppData();
  const [now] = useState(() => Date.now());
  const [section, setSection] = useState<Section>('lifts');
  const { segments, checking } = useRunEfforts(workouts);
  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />;
  const { profile } = settings;
  const range = CHART_RANGES.find((r) => r.value === settings.chartRange) ?? CHART_RANGES[1];
  const charts = buildCharts({ logs, exercises: settings.exercises, profile, workouts, recovery, activity, rangeDays: range.days, now });
  // Only a chart you pinned yourself goes on top (and isn't repeated below).
  const pinned = settings.pinnedChart ? pinnedChart(charts, settings.pinnedChart) : undefined;
  const pin = (id: string) => setPinnedChart(settings.pinnedChart === id ? undefined : id);
  const liftCards = settings.exercises.filter((ex) => historyFor(logs, ex.id).length > 0);
  // Charts with nothing in them yet stay hidden.
  const shown = charts.filter((c) => IN[section].includes(c.category) && c.count > 0 && c.id !== pinned?.id);
  const nothing = section !== 'records' && shown.length === 0 && (section !== 'lifts' || liftCards.length === 0) && !(section === 'recovery' && vo2Max);
  const nextRange = () => {
    const i = CHART_RANGES.findIndex((r) => r.value === range.value);
    setChartRange(CHART_RANGES[(i + 1) % CHART_RANGES.length].value);
  };

  return (
    <Screen>
      {pinned && <ChartCard chart={pinned} kicker="PINNED" pinned onPin={() => setPinnedChart(undefined)} />}
      <View style={[styles.row, { gap: space.sm }]}>
        <View style={{ flex: 1 }}>
          <Segmented options={SECTIONS} value={section} onChange={setSection} />
        </View>
        {section !== 'records' && (
          <Pressable
            onPress={nextRange}
            accessibilityLabel={`Time range ${range.label}, tap to change`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 2,
              paddingHorizontal: 10,
              paddingVertical: 10,
              borderRadius: radius.chip,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.card,
            }}
          >
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>{range.label}</Text>
            <Ionicons name="chevron-down" size={14} color={colors.muted} />
          </Pressable>
        )}
      </View>

      {nothing && (
        <Card>
          <Title size={18}>{section === 'lifts' ? 'Nothing to chart yet' : section === 'running' ? 'No runs yet' : 'No health data yet'}</Title>
          <Body muted>
            {section === 'lifts'
              ? 'Log your first workout and your lifts, sets and records show up here.'
              : section === 'running'
                ? 'Runs your watch records show up here with miles, pace and your longest run.'
                : 'Sleep, HRV and resting heart rate from Apple Health show up here after a few nights with your watch on.'}
          </Body>
          {section === 'lifts' && <Button title="Log a workout" onPress={() => router.push('/day')} />}
        </Card>
      )}
      {section === 'recovery' && vo2Max && (
        <Card>
          <Stat label="VO₂ max" value={`${vo2Max.value}`} sub={`from Apple Health, ${formatDay(vo2Max.date)}`} subTone="muted" />
        </Card>
      )}

      {section === 'lifts' &&
        liftCards.map((ex) => {
          const history = historyFor(logs, ex.id);
          const offset = loadOffset(ex, profile);
          const last = history[history.length - 1];
          const insight = liftInsight(history, profile, now, offset);
          const pill = STATUS_PILL[insight.status];
          const from = range.days === Infinity ? new Date(history[0].date).getTime() : now - range.days * 86400000;
          const points = history
            .filter((l) => new Date(l.date).getTime() >= from)
            .map((l) => ({ t: new Date(l.date).getTime(), v: estimatedOneRepMax(l.topSet, offset) }));
          const current = estimatedOneRepMax(last.topSet, offset);
          const pct = points.length > 1 ? (current - points[0].v) / points[0].v : undefined;
          const sets = liftSets(ex, logs, now);
          return (
            <Card key={ex.id}>
              <View style={styles.between}>
                <Title>{withEmoji(ex.name, liftEmoji(ex.id, ex.category))}</Title>
                <Pill text={pill.text} tone={pill.tone} />
              </View>
              <View style={[styles.row, { gap: space.lg, flexWrap: 'wrap', alignItems: 'flex-start' }]}>
                <Stat label="Last" value={`${formatWeight(last.topSet.weight, ex)} × ${last.topSet.reps}`} />
                <Stat
                  label="Est. 1RM"
                  value={`${Math.round(current)}`}
                  unit="lb"
                  info="e1rm"
                  sub={pct != null ? `${pct >= 0 ? '+' : '−'}${Math.abs(pct * 100).toFixed(1)}%` : undefined}
                  subTone={pct == null ? 'muted' : pct > 0 ? 'good' : pct < 0 ? 'bad' : 'muted'}
                />
                <Stat label="Sets, 7 days" value={`${sets.week}`} sub={`usual ${sets.avg}`} subTone="muted" />
              </View>
              {points.length > 0 ? (
                <LineChart points={points} from={Math.min(from, points[0].t)} to={now} />
              ) : (
                <Body muted>Nothing in this range.</Body>
              )}
              <View style={styles.between}>
                <Button
                  small
                  kind="ghost"
                  title="+ Past lift"
                  onPress={() => router.push({ pathname: '/baseline', params: { exerciseId: ex.id } })}
                />
                <Button
                  small
                  kind="secondary"
                  title="Share"
                  onPress={() => router.push({ pathname: '/share/[exerciseId]', params: { exerciseId: ex.id } })}
                />
              </View>
            </Card>
          );
        })}

      {section !== 'records' && shown.map((c) => <ChartCard key={c.id} chart={c} pinned={false} onPin={() => pin(c.id)} />)}

      {section === 'records' && <Records logs={logs} segments={segments} checking={checking} />}
    </Screen>
  );
}

/** A round medal with a ribbon, gold for the main record. */
function Medal({ tier = 'gold', icon }: { tier?: 'gold' | 'silver'; icon: keyof typeof Ionicons.glyphMap }) {
  const c = tier === 'gold' ? '#F5C542' : '#C9D1DA';
  return (
    <View style={{ width: 46, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 4, marginBottom: -4, zIndex: 0 }}>
        <View style={{ width: 9, height: 14, backgroundColor: colors.info, transform: [{ skewX: '-15deg' }] }} />
        <View style={{ width: 9, height: 14, backgroundColor: colors.danger, transform: [{ skewX: '15deg' }] }} />
      </View>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 19,
          backgroundColor: c,
          borderWidth: 3,
          borderColor: tier === 'gold' ? '#C99A1E' : '#8E99A6',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={18} color="#2A2111" />
      </View>
    </View>
  );
}

function Records({
  logs,
  segments,
  checking,
}: {
  logs: LiftLog[];
  segments: Record<string, { mile?: number; k5?: number }>;
  checking: number;
}) {
  const { settings, workouts } = useAppData();
  const lifts = liftMedals(settings.exercises, logs, settings.profile);
  const runs = runMedals(workouts, segments);
  const openLog = (l: LiftLog) =>
    router.push({ pathname: '/workout/[id]', params: { id: l.workoutId ?? `day:${l.date.slice(0, 10)}` } });

  return (
    <>
      {runs.length > 0 && (
        <Card>
          <View style={styles.between}>
            <Title>Running</Title>
            {checking > 0 && <Text style={{ color: colors.faint, fontSize: 12 }}>checking {checking} runs…</Text>}
          </View>
          <View style={[styles.row, { flexWrap: 'wrap', gap: space.md }]}>
            {runs.map((m) => (
              <Pressable
                key={m.key}
                onPress={() => router.push({ pathname: '/workout/[id]', params: { id: m.workout.id } })}
                style={{
                  width: '47%',
                  backgroundColor: colors.cardAlt,
                  borderRadius: radius.md,
                  padding: space.md,
                  gap: 4,
                  alignItems: 'flex-start',
                }}
              >
                <Medal icon={m.key === 'long' ? 'trail-sign' : 'stopwatch'} />
                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>{m.label.toUpperCase()}</Text>
                <Text style={{ color: colors.text, fontSize: 22, fontWeight: '900' }}>{m.value}</Text>
                <Text style={{ color: colors.faint, fontSize: 12 }}>
                  {formatDay(m.workout.start)}
                  {m.key === 'mile' || m.key === '5k' ? ` · in a ${m.workout.distanceMi} mi run` : ''}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>
      )}
      {lifts.map((m) => {
        const ex = settings.exercises.find((e) => e.id === m.exerciseId);
        return (
          <Card key={m.exerciseId}>
            <View style={styles.between}>
              <Title>{withEmoji(m.name, liftEmoji(m.exerciseId))}</Title>
            </View>
            <View style={[styles.row, { gap: space.md }]}>
              {m.bestE1rm && (
                <Pressable onPress={() => openLog(m.bestE1rm!.log)} style={[styles.row, { flex: 1, gap: 6 }]}>
                  <Medal icon="trophy" />
                  <View>
                    <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>BEST E1RM</Text>
                    <Text style={{ color: colors.text, fontSize: 20, fontWeight: '900' }}>{m.bestE1rm.value} lb</Text>
                    <Text style={{ color: colors.faint, fontSize: 11 }}>{formatDay(m.bestE1rm.log.date)}</Text>
                  </View>
                </Pressable>
              )}
              {m.heaviest && (
                <Pressable onPress={() => openLog(m.heaviest!.log)} style={[styles.row, { flex: 1, gap: 6 }]}>
                  <Medal tier="silver" icon="barbell" />
                  <View>
                    <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>HEAVIEST</Text>
                    <Text style={{ color: colors.text, fontSize: 20, fontWeight: '900' }}>
                      {formatWeight(m.heaviest.set.weight, ex)} × {m.heaviest.set.reps}
                    </Text>
                    <Text style={{ color: colors.faint, fontSize: 11 }}>{formatDay(m.heaviest.log.date)}</Text>
                  </View>
                </Pressable>
              )}
            </View>
            {m.repRecords.length > 0 && (
              <View style={{ gap: 6 }}>
                <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>REP RECORDS</Text>
                <View style={[styles.row, { flexWrap: 'wrap', gap: 8 }]}>
                  {m.repRecords.map((r) => (
                    <Pressable
                      key={`${r.set.weight}x${r.set.reps}`}
                      onPress={() => openLog(r.log)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingVertical: 6,
                        paddingHorizontal: 10,
                        borderRadius: radius.chip,
                        backgroundColor: colors.warnSoft,
                      }}
                    >
                      <Ionicons name="medal" size={14} color={colors.warn} />
                      <Text style={{ color: colors.text, fontWeight: '800' }}>
                        {formatWeight(r.set.weight, ex)} × {r.set.reps}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </Card>
        );
      })}
      {runs.length === 0 && lifts.length === 0 && <Body muted>Records show up once you log lifts or record runs.</Body>}
    </>
  );
}
