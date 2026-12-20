import { useScrollToTop } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { useAppData } from '@/data/AppData';
import { buildFeed, FeedItem } from '@/logic/feed';
import { Chip, styles } from '@/ui/components';
import { FeedPost } from '@/ui/Feed';
import { colors, space } from '@/ui/theme';

// History as a feed: every workout as a post, newest first.
const FILTERS: { key: 'all' | FeedItem['kind']; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'strength', label: 'Lifting' },
  { key: 'run', label: 'Runs' },
  { key: 'cardio', label: 'Other cardio' },
];

export default function HistoryScreen() {
  const { loading, workouts, logs, settings } = useAppData();
  const [filter, setFilter] = useState<'all' | FeedItem['kind']>('all');
  const listRef = useRef<FlatList<FeedItem>>(null);
  useScrollToTop(listRef as never);
  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.accent} />;
  const feed = buildFeed(workouts, logs, settings.workouts).filter((i) => filter === 'all' || i.kind === filter);

  return (
    <FlatList
      ref={listRef}
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, maxWidth: 560, width: '100%', alignSelf: 'center' }}
      data={feed}
      keyExtractor={(i) => i.id}
      initialNumToRender={6}
      windowSize={7}
      ListHeaderComponent={
        <View style={[styles.row, { flexWrap: 'wrap', marginBottom: space.sm }]}>
          {FILTERS.map((f) => (
            <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
          ))}
        </View>
      }
      ListEmptyComponent={<Text style={{ color: colors.muted }}>No workouts yet.</Text>}
      renderItem={({ item }) => <FeedPost item={item} />}
    />
  );
}
