import { useLocalSearchParams } from 'expo-router';
import { useAppData } from '@/data/AppData';
import { buildFeed } from '@/logic/feed';
import { Body, Screen } from '@/ui/components';
import { FeedPost } from '@/ui/Feed';

// One workout in full: stats, route, every set, and a way to edit the lifts.
export default function WorkoutScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { workouts, logs, settings } = useAppData();
  const item = buildFeed(workouts, logs, settings.workouts).find((i) => i.id === id);
  return <Screen>{item ? <FeedPost item={item} full /> : <Body muted>This workout is no longer in Apple Health.</Body>}</Screen>;
}
