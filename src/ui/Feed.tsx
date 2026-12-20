import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, Share, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { formatWeight, loadOffset } from '@/data/types';
import { health } from '@/health';
import { RoutePoint, WorkoutDetail } from '@/health/types';
import { formatClock } from '@/logic/efforts';
import { FeedItem } from '@/logic/feed';
import { detectPRs } from '@/logic/records';
import { Button, Card, Squish, styles, Title } from './components';
import { colors, formatDay, formatTime, radius, shape, space } from './theme';
import { KIND_EMOJI, typeEmoji, withEmoji } from './emoji';

const ICON: Record<FeedItem['kind'], keyof typeof Ionicons.glyphMap> = {
  strength: 'barbell',
  run: 'walk',
  cardio: 'bicycle',
  other: 'pulse',
};

/** Heart rate and route for a Health workout, loaded when it's shown. */
export function useWorkoutDetail(id: string | undefined) {
  const [detail, setDetail] = useState<WorkoutDetail>({});
  useEffect(() => {
    if (!id) return;
    let live = true;
    health
      .getWorkoutDetail(id)
      .then((d) => live && setDetail(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [id]);
  return detail;
}

/** The post title, with body-part emoji in the Brainrot theme. */
function useTitle(item: FeedItem) {
  const { settings } = useAppData();
  if (item.kind !== 'strength') return withEmoji(item.title, KIND_EMOJI[item.kind]);
  const types = item.typeIds.map((id) => settings.workouts.find((t) => t.id === id)).filter((t) => !!t);
  return withEmoji(item.title, types.length ? types.map(typeEmoji).join('') : KIND_EMOJI.strength);
}

/** One line per workout, for Today's recent list. */
export function FeedRow({ item, first }: { item: FeedItem; first: boolean }) {
  const title = useTitle(item);
  const w = item.workout;
  const unlogged = item.kind === 'strength' && item.entries.length === 0;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/workout/[id]', params: { id: item.id } })}
      style={({ pressed }) => ({
        paddingVertical: 10,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.border,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <KindIcon kind={item.kind} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }} numberOfLines={1}>
          {title}
        </Text>
        <Text style={{ fontSize: 13, color: colors.muted }}>
          {formatDay(item.date)}
          {w ? ` · ${w.durationMin} min` : ''}
          {w?.distanceMi ? ` · ${w.distanceMi} mi` : ''}
          {item.entries.length ? ` · ${item.entries.length} ${item.entries.length === 1 ? 'lift' : 'lifts'}` : ''}
        </Text>
      </View>
      {unlogged ? (
        <Button small title="Log" onPress={() => router.push({ pathname: '/log', params: { workoutId: item.id } })} />
      ) : (
        <Ionicons name="chevron-forward" size={18} color={colors.faint} />
      )}
    </Pressable>
  );
}

function KindIcon({ kind, size = 36 }: { kind: FeedItem['kind']; size?: number }) {
  const c = kind === 'run' ? colors.info : kind === 'strength' ? colors.accent : colors.good;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.min(size / 2, radius.md + 6),
        backgroundColor: colors.cardAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name={ICON[kind]} size={size * 0.55} color={c} />
    </View>
  );
}

// Map tiles: Esri's plain gray street maps (dark or light to match the theme),
// built on OpenStreetMap and other data, with the credit shown on the map. Free
// for personal and development use; selling the app needs an ArcGIS plan (or a
// switch to Apple's MapKit).
const TILE = 256;
const tileUrl = (z: number, x: number, y: number) =>
  `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/${shape.dark ? 'World_Dark_Gray_Base' : 'World_Light_Gray_Base'}/MapServer/tile/${z}/${y}/${x}`;

/** Web Mercator position of a point, in pixels of the whole world map at zoom 0. */
function mercator(lat: number, lon: number) {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return { x: ((lon + 180) / 360) * TILE, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE };
}

/** A GPS route drawn over a street map: the line, a green start and a red finish. */
export function RouteSketch({ route, height = 170 }: { route: RoutePoint[]; height?: number }) {
  const [width, setWidth] = useState(0);
  const step = Math.max(1, Math.floor(route.length / 160));
  const pts = route.filter((_, i) => i % step === 0 || i === route.length - 1).map((p) => mercator(p.lat, p.lon));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pad = 22;
  // How much to blow up the zoom-0 world so the route fills the box, split into a
  // whole map zoom level (for the tiles) and a leftover shrink between ½ and 1,
  // so tiles are drawn a bit smaller than their size and stay sharp.
  const fit = width
    ? Math.min((width - pad * 2) / Math.max(1e-9, maxX - minX), (height - pad * 2) / Math.max(1e-9, maxY - minY))
    : 1;
  const z = Math.max(1, Math.min(16, Math.ceil(Math.log2(fit))));
  const scale = Math.min(fit, 2 ** 16);
  const stretch = scale / 2 ** z;
  // Screen position of world pixel (x, y): centered on the route.
  const left = ((minX + maxX) / 2) * scale - width / 2;
  const top = ((minY + maxY) / 2) * scale - height / 2;
  const xy = pts.map((p) => ({ x: p.x * scale - left, y: p.y * scale - top }));
  const tileSize = TILE * stretch;
  const tiles: { x: number; y: number; key: string }[] = [];
  if (width) {
    const n = 2 ** z;
    for (let ty = Math.floor(top / tileSize); ty <= Math.floor((top + height) / tileSize); ty++)
      for (let tx = Math.floor(left / tileSize); tx <= Math.floor((left + width) / tileSize); tx++)
        if (ty >= 0 && ty < n) tiles.push({ x: tx, y: ty, key: `${z}/${tx}/${ty}` });
  }
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height, borderRadius: radius.md, backgroundColor: colors.cardAlt, overflow: 'hidden' }}
    >
      {tiles.map((t) => (
        <Image
          key={t.key}
          source={{ uri: tileUrl(z, ((t.x % 2 ** z) + 2 ** z) % 2 ** z, t.y) }}
          style={{ position: 'absolute', left: t.x * tileSize - left, top: t.y * tileSize - top, width: tileSize + 0.5, height: tileSize + 0.5 }}
        />
      ))}
      {width > 0 &&
        xy.slice(1).map((b, i) => {
          const a = xy[i];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          return (
            <View
              key={i}
              style={{
                position: 'absolute',
                left: (a.x + b.x) / 2 - len / 2,
                top: (a.y + b.y) / 2 - 2,
                width: len + 1.5,
                height: 4,
                borderRadius: 2,
                backgroundColor: ROUTE_COLOR,
                transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
              }}
            />
          );
        })}
      {width > 0 && xy.length > 1 && (
        <>
          <View style={dot(xy[0], colors.good)} />
          <View style={dot(xy[xy.length - 1], colors.danger)} />
        </>
      )}
      <Text style={{ position: 'absolute', right: 6, bottom: 3, fontSize: 9, color: shape.dark ? '#aaa' : '#555' }}>
        Powered by Esri · © OpenStreetMap
      </Text>
    </View>
  );
}

/** Strava-style orange reads well on both light and dark maps. */
const ROUTE_COLOR = '#FC5200';

const dot = (p: { x: number; y: number }, c: string) => ({
  position: 'absolute' as const,
  left: p.x - 6,
  top: p.y - 6,
  width: 12,
  height: 12,
  borderRadius: 6,
  backgroundColor: c,
  borderWidth: 2,
  borderColor: '#fff',
});

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ minWidth: 64 }}>
      <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '700' }}>{label.toUpperCase()}</Text>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}

/**
 * A workout as a feed post, Strava style: title, when, key stats, the route
 * for outdoor runs, and the lifts logged with record medals.
 */
export function FeedPost({ item, full }: { item: FeedItem; full?: boolean }) {
  const { settings, logs } = useAppData();
  const title = useTitle(item);
  const w = item.workout;
  const detail = useWorkoutDetail(w && (item.kind === 'run' || item.kind === 'cardio' || full) ? w.id : undefined);
  const sorted = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const exOf = (id: string) => settings.exercises.find((e) => e.id === id);
  const open = () => router.push({ pathname: '/workout/[id]', params: { id: item.id } });
  const logParams = w ? { workoutId: w.id } : { day: item.id.slice(4) };

  const stats: [string, string][] = [];
  if (w) stats.push(['Time', `${w.durationMin} min`]);
  if (w?.distanceMi) stats.push(['Distance', `${w.distanceMi} mi`]);
  if (w?.distanceMi && item.kind === 'run') stats.push(['Pace', `${formatClock((w.durationMin * 60) / w.distanceMi)} /mi`]);
  if (detail.avgHr ?? w?.avgHeartRate) stats.push(['Avg HR', `${detail.avgHr ?? w?.avgHeartRate}`]);
  if (w?.activeEnergyKcal) stats.push(['Calories', `${w.activeEnergyKcal}`]);

  const lines = item.entries.map((l) => `${exOf(l.exerciseId)?.name ?? 'Lift'} ${formatWeight(l.topSet.weight, exOf(l.exerciseId))} × ${l.topSet.reps}`);
  const share = () => {
    const message = [
      `${title} · ${formatDay(item.date)}`,
      stats.map(([l, v]) => `${l} ${v}`).join(' · '),
      ...lines,
    ]
      .filter(Boolean)
      .join('\n');
    // The browser preview may have no share sheet; nothing to do then.
    Share.share({ message }).catch(() => {});
  };

  const body = (
    <Card>
      <View style={[styles.row, { gap: space.md }]}>
        <KindIcon kind={item.kind} size={42} />
        <View style={{ flex: 1 }}>
          <Title size={18}>{title}</Title>
          <Text style={{ color: colors.muted, fontSize: 13 }}>
            {formatDay(item.date)} at {formatTime(item.date)}
            {w?.source ? ` · ${w.source}` : ''}
          </Text>
        </View>
        <Pressable onPress={share} hitSlop={10} accessibilityLabel="Share this workout" style={{ padding: 4 }}>
          <Ionicons name="share-outline" size={22} color={colors.muted} />
        </Pressable>
      </View>
      {stats.length > 0 && (
        <View style={[styles.row, { gap: space.lg, flexWrap: 'wrap' }]}>
          {stats.map(([l, v]) => (
            <StatBlock key={l} label={l} value={v} />
          ))}
        </View>
      )}
      {detail.route && <RouteSketch route={detail.route} height={full ? 240 : 170} />}
      {item.entries.length > 0 && (
        <View style={{ gap: 6 }}>
          {item.entries.map((l) => {
            const ex = exOf(l.exerciseId);
            const i = sorted.findIndex((x) => x.id === l.id);
            const prs = detectPRs(l, sorted.slice(0, i), loadOffset(ex, settings.profile));
            return (
              <View key={l.id} style={styles.between}>
                <Text style={{ color: colors.text, fontSize: 15, flex: 1 }} numberOfLines={1}>
                  {ex?.name ?? 'Lift'}
                </Text>
                <View style={[styles.row, { gap: 6 }]}>
                  {prs.length > 0 && <Ionicons name="medal" size={16} color={colors.warn} />}
                  <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>
                    {formatWeight(l.topSet.weight, ex)} × {l.topSet.reps}
                  </Text>
                  {l.extraSets.length > 0 && <Text style={{ color: colors.muted, fontSize: 13 }}>+{l.extraSets.length}</Text>}
                </View>
              </View>
            );
          })}
          {full &&
            item.entries.map((l) =>
              l.extraSets.length ? (
                <Text key={`x${l.id}`} style={{ color: colors.muted, fontSize: 13 }}>
                  {exOf(l.exerciseId)?.name}: {[l.topSet, ...l.extraSets].map((s) => `${formatWeight(s.weight, exOf(l.exerciseId))}×${s.reps}`).join(', ')}
                </Text>
              ) : null
            )}
        </View>
      )}
      {item.kind === 'strength' && full && (
        <Button
          small
          kind={item.entries.length ? 'secondary' : 'primary'}
          title={item.entries.length ? 'Edit lifts' : 'Log lifts'}
          onPress={() => router.push({ pathname: '/log', params: logParams })}
        />
      )}
      {/* Unlogged lifting in the feed: a small chip, so runs and logged workouts stand out. */}
      {item.kind === 'strength' && !full && item.entries.length === 0 && (
        <Pressable
          onPress={() => router.push({ pathname: '/log', params: logParams })}
          style={{
            alignSelf: 'flex-start',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingVertical: 6,
            paddingHorizontal: 12,
            borderRadius: 999,
            borderWidth: 1,
            borderColor: colors.accent,
          }}
        >
          <Ionicons name="add" size={16} color={colors.accent} />
          <Text style={{ color: colors.accent, fontWeight: '700', fontSize: 14 }}>Log lifts</Text>
        </Pressable>
      )}
    </Card>
  );
  return full ? body : <Squish onPress={open} scaleTo={0.98}>{body}</Squish>;
}
