import { Text, View } from 'react-native';
import { colors } from './theme';

// A story-shaped (9:16) card for Instagram or TikTok stories. On iPhone this
// gets turned into an image with the share sheet; in the browser, screenshot it.

export function ShareCard({
  kicker,
  liftName,
  big,
  lines,
  series,
  date,
}: {
  kicker: string;
  liftName: string;
  /** The headline number, e.g. "235 × 5" */
  big: string;
  lines: string[];
  series: number[];
  date: string;
}) {
  const min = series.length ? Math.min(...series) * 0.97 : 0;
  const max = series.length ? Math.max(...series) : 1;
  return (
    <View
      style={{
        width: 300,
        aspectRatio: 9 / 16,
        alignSelf: 'center',
        borderRadius: 22,
        overflow: 'hidden',
        backgroundColor: '#0E1013',
        borderWidth: 1,
        borderColor: colors.border,
        padding: 22,
        justifyContent: 'space-between',
      }}
    >
      <View style={{ gap: 6 }}>
        <View
          style={{
            alignSelf: 'flex-start',
            backgroundColor: colors.accent,
            borderRadius: 6,
            paddingHorizontal: 8,
            paddingVertical: 3,
          }}
        >
          <Text style={{ color: colors.onAccent, fontWeight: '900', fontSize: 12, letterSpacing: 1 }}>{kicker}</Text>
        </View>
        <Text style={{ color: colors.muted, fontSize: 14, fontWeight: '700', marginTop: 10 }}>{liftName.toUpperCase()}</Text>
        <Text style={{ color: colors.text, fontSize: 48, fontWeight: '900', letterSpacing: -1, lineHeight: 52 }}>{big}</Text>
        {lines.map((l) => (
          <Text key={l} style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}>
            {l}
          </Text>
        ))}
      </View>

      <View style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 110, gap: 4 }}>
          {series.map((v, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: max === min ? 110 : 8 + ((v - min) / (max - min)) * 102,
                borderRadius: 3,
                backgroundColor: i === series.length - 1 ? colors.accent : '#2A303A',
              }}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: 14, letterSpacing: 0.5 }}>
            WORKOUT<Text style={{ color: colors.accent }}> COACH</Text>
          </Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{date}</Text>
        </View>
      </View>
    </View>
  );
}
