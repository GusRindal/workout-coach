import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, ViewStyle } from 'react-native';
import { colors, radius, space } from './theme';

// Small set of shared building blocks so every screen looks the same.

export function Screen({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={styles.screen}>
      <View style={styles.column}>{children}</View>
    </ScrollView>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[styles.card, style as ViewStyle]}>{children}</View>;
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Title({ children, size = 17 }: { children: React.ReactNode; size?: number }) {
  return <Text style={{ fontSize: size, fontWeight: '700', color: colors.text }}>{children}</Text>;
}

export function Body({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return <Text style={[styles.body, muted && { color: colors.muted }]}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled,
  small,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger' | 'ghost';
  disabled?: boolean;
  small?: boolean;
}) {
  const bg =
    kind === 'primary' ? colors.accent : kind === 'danger' ? colors.dangerSoft : kind === 'ghost' ? 'transparent' : colors.cardAlt;
  const fg = kind === 'primary' ? colors.onAccent : kind === 'danger' ? colors.danger : kind === 'ghost' ? colors.muted : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        small && { paddingVertical: 8, paddingHorizontal: space.md },
        { backgroundColor: bg, opacity: disabled ? 0.35 : pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }, small && { fontSize: 14 }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && { backgroundColor: colors.accent, borderColor: colors.accent }]}
    >
      <Text style={[styles.chipText, selected && { color: colors.onAccent, fontWeight: '600' }]}>{label}</Text>
    </Pressable>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T | undefined;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, on && styles.segmentOn]}
          >
            <Text style={[styles.segmentText, on && { color: colors.text, fontWeight: '600' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ''))}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        keyboardType="decimal-pad"
        style={styles.input}
        accessibilityLabel={label}
      />
    </View>
  );
}

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'neutral' | 'accent';

const TONES: Record<Tone, { bg: string; fg: string }> = {
  good: { bg: colors.goodSoft, fg: colors.good },
  warn: { bg: colors.warnSoft, fg: colors.warn },
  bad: { bg: colors.dangerSoft, fg: colors.danger },
  info: { bg: colors.infoSoft, fg: colors.info },
  neutral: { bg: colors.cardAlt, fg: colors.muted },
  accent: { bg: colors.accentSoft, fg: colors.accent },
};

export function Pill({ text, tone }: { text: string; tone: Tone }) {
  const t = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <Text style={[styles.pillText, { color: t.fg }]}>{text}</Text>
    </View>
  );
}

export function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View>
      <Text style={{ fontSize: 12, color: colors.muted }}>{label}</Text>
      <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>
        {value}
        {unit ? <Text style={{ fontSize: 13, fontWeight: '600', color: colors.muted }}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

/** Simple bar chart. The last bar is highlighted. */
export function Bars({ values, height = 80, highlight = colors.accent }: { values: number[]; height?: number; highlight?: string }) {
  if (!values.length) return null;
  const min = Math.min(...values) * 0.97;
  const max = Math.max(...values);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 5 }}>
      {values.map((v, i) => {
        const h = max === min ? height : 10 + ((v - min) / (max - min)) * (height - 10);
        return (
          <View
            key={i}
            style={{
              flex: 1,
              height: h,
              borderRadius: 4,
              backgroundColor: i === values.length - 1 ? highlight : colors.cardAlt,
            }}
          />
        );
      })}
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { padding: space.lg, paddingBottom: 56 },
  column: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: space.md },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: space.sm,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: space.sm,
  },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
  button: { paddingVertical: 13, paddingHorizontal: space.lg, borderRadius: radius.md, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipText: { fontSize: 14, color: colors.text },
  segmented: { flexDirection: 'row', backgroundColor: colors.bg, borderRadius: radius.sm, padding: 3, borderWidth: 1, borderColor: colors.border },
  segment: { flex: 1, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center', borderRadius: 6 },
  segmentOn: { backgroundColor: colors.cardAlt },
  segmentText: { fontSize: 13, color: colors.muted, textAlign: 'center' },
  fieldLabel: { fontSize: 12, color: colors.muted, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingVertical: 11,
    paddingHorizontal: 12,
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    backgroundColor: colors.bg,
  },
  pill: { alignSelf: 'flex-start', paddingVertical: 3, paddingHorizontal: 9, borderRadius: 999 },
  pillText: { fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
});
