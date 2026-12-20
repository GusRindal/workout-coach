import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';
import { ChartDef, formatPace } from './chartCatalog';
import { BarChart, Body, Card, LineChart, Squish, styles, Title } from './components';
import { colors } from './theme';

/** One chart with its title and a pin button. */
export function ChartCard({
  chart,
  pinned,
  onPin,
  kicker,
}: {
  chart: ChartDef;
  pinned: boolean;
  onPin: () => void;
  kicker?: string;
}) {
  const empty = chart.count === 0;
  const fmt = (v: number) =>
    chart.format === 'pace' ? formatPace(v) : chart.format === 'decimal' ? String(Math.round(v * 10) / 10) : String(Math.round(v));
  return (
    <Card>
      <View style={styles.between}>
        <View style={{ flex: 1, gap: 2 }}>
          {kicker ? (
            <Text style={{ color: colors.accent, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 }}>{kicker}</Text>
          ) : (
            <Text style={{ color: colors.faint, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 }}>
              {chart.category.toUpperCase()}
            </Text>
          )}
          <Title size={18}>{chart.title}</Title>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{chart.subtitle}</Text>
        </View>
        <Squish
          onPress={onPin}
          accessibilityLabel={pinned ? `Unpin ${chart.title}` : `Pin ${chart.title} to Progress`}
          scaleTo={0.8}
          hitSlop={8}
          style={{
            width: 38,
            height: 38,
            borderRadius: 19,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pinned ? colors.accentSoft : colors.cardAlt,
          }}
        >
          <Ionicons name={pinned ? 'pin' : 'pin-outline'} size={18} color={pinned ? colors.accent : colors.muted} />
        </Squish>
      </View>
      {empty ? (
        <Body muted>No data yet.</Body>
      ) : chart.kind === 'line' && chart.line ? (
        <LineChart points={chart.line.points} from={chart.line.from} to={chart.line.to} formatValue={fmt} />
      ) : chart.bars ? (
        <BarChart bars={chart.bars} goal={chart.goal} formatValue={fmt} />
      ) : null}
    </Card>
  );
}
