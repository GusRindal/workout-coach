import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { WorkoutType } from '@/data/types';
import { dotColor, dotLabel, dotsByDay, monthCounts, monthGrid } from '@/logic/calendar';
import { FeedItem } from '@/logic/feed';
import { Card, styles, Title } from './components';
import { KIND_EMOJI, typeEmoji, withEmoji } from './emoji';
import { FeedRow } from './Feed';
import { colors, localDateKey, radius, space } from './theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A month of workouts: a colored dot per workout type each day, tap a day to see what you did. */
export function MonthCalendar({ feed, types }: { feed: FeedItem[]; types: WorkoutType[] }) {
  const [now] = useState(() => new Date());
  const [month, setMonth] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [picked, setPicked] = useState<string | null>(null);
  const today = localDateKey(now.toISOString());
  const dots = dotsByDay(feed);
  const grid = monthGrid(month.y, month.m);
  const { sessions, counts } = monthCounts(dots, month.y, month.m);
  const isThisMonth = month.y === now.getFullYear() && month.m === now.getMonth();
  const shift = (d: number) => {
    const t = new Date(month.y, month.m + d, 1);
    setMonth({ y: t.getFullYear(), m: t.getMonth() });
    setPicked(null);
  };
  const color = (key: string) => dotColor(key, types, colors);
  const label = (key: string) => {
    const t = types.find((x) => `t:${x.id}` === key);
    const emoji = t ? typeEmoji(t) : key === 'run' ? KIND_EMOJI.run : key === 'cardio' ? KIND_EMOJI.cardio : KIND_EMOJI.strength;
    return withEmoji(dotLabel(key, types), emoji);
  };
  const dayItems = picked ? feed.filter((f) => localDateKey(f.date) === picked).sort((a, b) => a.date.localeCompare(b.date)) : [];

  return (
    <Card>
      <View style={styles.between}>
        <View style={[styles.row, { gap: 4 }]}>
          <Title size={16}>
            {MONTHS[month.m]}
            {month.y !== now.getFullYear() ? ` ${month.y}` : ''}
          </Title>
        </View>
        <View style={[styles.row, { gap: 2 }]}>
          <Pressable onPress={() => shift(-1)} hitSlop={8} accessibilityLabel="Previous month" style={{ padding: 4 }}>
            <Ionicons name="chevron-back" size={20} color={colors.muted} />
          </Pressable>
          <Pressable
            onPress={() => shift(1)}
            disabled={isThisMonth}
            hitSlop={8}
            accessibilityLabel="Next month"
            style={{ padding: 4, opacity: isThisMonth ? 0.25 : 1 }}
          >
            <Ionicons name="chevron-forward" size={20} color={colors.muted} />
          </Pressable>
        </View>
      </View>

      <View>
        <View style={{ flexDirection: 'row' }}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => (
            <Text key={i} style={{ flex: 1, textAlign: 'center', color: colors.faint, fontSize: 11, fontWeight: '700' }}>
              {l}
            </Text>
          ))}
        </View>
        {grid.map((week, wi) => (
          <View key={wi} style={{ flexDirection: 'row' }}>
            {week.map((day, di) => {
              if (!day) return <View key={di} style={{ flex: 1, height: 46 }} />;
              const ds = dots.get(day) ?? [];
              const shown = ds.slice(0, 3);
              const isToday = day === today;
              const isPicked = day === picked;
              return (
                <Pressable
                  key={di}
                  onPress={() => setPicked(isPicked || !ds.length ? null : day)}
                  style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', gap: 3 }}
                >
                  <View
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isPicked ? colors.cardAlt : 'transparent',
                      borderWidth: isToday ? 1.5 : 0,
                      borderColor: colors.accent,
                    }}
                  >
                    <Text
                      style={{
                        color: day > today ? colors.faint : ds.length ? colors.text : colors.muted,
                        fontSize: 13,
                        fontWeight: ds.length ? '800' : '500',
                      }}
                    >
                      {Number(day.slice(8))}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 2, height: 6, alignItems: 'center' }}>
                    {shown.map((d, i) => (
                      <View key={i} style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color(d.key) }} />
                    ))}
                    {ds.length > 3 && <Text style={{ color: colors.muted, fontSize: 8, fontWeight: '900', lineHeight: 8 }}>+</Text>}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {dayItems.length > 0 && (
        <View style={{ backgroundColor: colors.cardAlt, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 2 }}>
          {dayItems.map((it, i) => (
            <FeedRow key={it.id} item={it} first={i === 0} />
          ))}
        </View>
      )}

      <Text style={{ color: colors.text, fontSize: 14, fontWeight: '700' }}>
        {sessions} {sessions === 1 ? 'workout' : 'workouts'} {isThisMonth ? 'so far this month' : 'this month'}
      </Text>
      {counts.length > 0 && (
        <View style={[styles.row, { flexWrap: 'wrap', gap: space.md, rowGap: 6 }]}>
          {counts.map(([key, n]) => (
            <View key={key} style={[styles.row, { gap: 5 }]}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color(key) }} />
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {label(key)} {n}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}
