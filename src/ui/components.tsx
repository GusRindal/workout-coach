import Ionicons from '@expo/vector-icons/Ionicons';
import { useScrollToTop } from 'expo-router';
import React, { createContext, useContext, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  GestureResponderEvent,
  HostInstance,
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  TextInputInstance,
  View,
  ViewStyle,
} from 'react-native';
import { INFO, InfoEntry, InfoKey } from './info';
import { colors, onThemeChange, radius, shape, space } from './theme';

// Small set of shared building blocks so every screen looks the same.

/** Lets a text field ask the screen to scroll it above the keyboard. */
const RevealContext = createContext<(node: HostInstance | null) => void>(() => {});

export function Screen({ children }: { children: React.ReactNode }) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const contentRef = useRef<HostInstance>(null);
  const focused = useRef<HostInstance | null>(null);
  const [keyboardPad, setKeyboardPad] = useState(0);
  // Tapping the tab you're already on scrolls back to the top.
  useScrollToTop(scrollRef as never);

  const scrollToFocused = () => {
    const node = focused.current;
    if (!node || !contentRef.current) return;
    node.measureLayout(
      contentRef.current,
      // Put the field in the top third of the screen, well above the keyboard.
      (_x: number, y: number) => scrollRef.current?.scrollTo({ y: Math.max(0, y - 140), animated: true }),
      () => {}
    );
  };

  React.useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      // Extra room at the bottom so fields near the end can scroll above the keyboard.
      setKeyboardPad(e.endCoordinates.height);
      setTimeout(scrollToFocused, 30);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      focused.current = null;
      setKeyboardPad(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const reveal = (node: HostInstance | null) => {
    focused.current = node;
    // Moving between fields with the keyboard already open, or the browser.
    setTimeout(scrollToFocused, 120);
  };

  return (
    <RevealContext.Provider value={reveal}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={[styles.screen, { paddingBottom: 56 + keyboardPad }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        <View ref={contentRef} style={styles.column} collapsable={false}>
          {children}
        </View>
      </ScrollView>
    </RevealContext.Provider>
  );
}

/** Native driver where it exists (iPhone); the browser animates on the JS side. */
const NATIVE = Platform.OS !== 'web';

/** Wraps something tappable so it squishes when pressed and springs back on release. */
export function Squish({
  children,
  onPress,
  disabled,
  style,
  scaleTo = 0.95,
  accessibilityLabel,
  accessibilityState,
  accessibilityRole = 'button',
  hitSlop,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: ViewStyle | (ViewStyle | false | undefined)[];
  scaleTo?: number;
  accessibilityLabel?: string;
  accessibilityState?: { selected?: boolean; checked?: boolean; disabled?: boolean };
  accessibilityRole?: 'button' | 'checkbox';
  hitSlop?: number;
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const to = (v: number, bouncy: boolean) =>
    Animated.spring(scale, { toValue: v, useNativeDriver: NATIVE, speed: bouncy ? 14 : 40, bounciness: bouncy ? 12 : 0 }).start();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => to(scaleTo, false)}
      onPressOut={() => to(1, true)}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
      hitSlop={hitSlop}
    >
      <Animated.View style={[style as ViewStyle, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Fades and slides in when it first appears. */
export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle | ViewStyle[] }) {
  const [t] = useState(() => new Animated.Value(0));
  React.useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }).start();
  }, [t]);
  return (
    <Animated.View
      style={[
        styles.card,
        style as ViewStyle,
        { opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Title({ children, size = 17 }: { children: React.ReactNode; size?: number }) {
  return (
    <Text
      style={{
        fontSize: size,
        fontWeight: shape.titleWeight,
        fontStyle: shape.italicTitles ? 'italic' : 'normal',
        color: colors.text,
        letterSpacing: size >= 22 ? -0.4 : 0,
      }}
    >
      {children}
    </Text>
  );
}

export function Body({ children, muted }: { children: React.ReactNode; muted?: boolean }) {
  return <Text style={[styles.body, muted && { color: colors.muted }]}>{children}</Text>;
}

/** Darkens a hex color, for the pressable edge under game-style buttons. */
function shade(hex: string, f = 0.7) {
  if (!hex.startsWith('#')) return hex;
  const n = parseInt(hex.slice(1, 7), 16);
  const c = (v: number) => Math.round(v * f).toString(16).padStart(2, '0');
  return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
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
  const depth = kind === 'ghost' ? 0 : shape.buttonDepth;
  return (
    <Squish
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.94}
      style={[
        styles.button,
        small && { paddingVertical: 8, paddingHorizontal: space.md },
        { backgroundColor: bg, opacity: disabled ? 0.35 : 1 },
        depth > 0 && { borderBottomWidth: depth, borderBottomColor: kind === 'primary' ? shade(colors.accent) : colors.border },
        kind === 'secondary' && !shape.dark && radius.button === 0 && { borderWidth: 1.5, borderColor: colors.text },
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          { color: fg },
          small && { fontSize: 14 },
          shape.upper && { textTransform: 'uppercase', letterSpacing: 0.6 },
          shape.italicTitles && { fontStyle: 'italic' },
        ]}
      >
        {title}
      </Text>
    </Squish>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Squish
      accessibilityState={{ selected }}
      onPress={onPress}
      scaleTo={0.9}
      style={[styles.chip, selected && { backgroundColor: colors.accent, borderColor: colors.accent }]}
    >
      <Text style={[styles.chipText, selected && { color: colors.onAccent, fontWeight: '700' }]}>{label}</Text>
    </Squish>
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
  signed,
  info,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Allow negative numbers (assisted pull-ups and dips). Adds a ± button, since the iPhone number pad has no minus key. */
  signed?: boolean;
  info?: InfoKey;
}) {
  const reveal = useContext(RevealContext);
  const inputRef = useRef<TextInputInstance>(null);
  const negative = value.startsWith('-');
  const clean = (t: string) => {
    const digits = t.replace(/[^0-9.]/g, '');
    return signed && t.trim().startsWith('-') ? `-${digits}` : digits;
  };
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <LabelRow label={label} info={info} />
      <View style={{ flexDirection: 'row', gap: 6, minWidth: 0 }}>
        {signed && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={negative ? 'Make positive (added weight)' : 'Make negative (assisted)'}
            onPress={() => onChange(negative ? value.slice(1) : `-${value}`)}
            style={[
              styles.input,
              { paddingHorizontal: 10, justifyContent: 'center', borderColor: negative ? colors.accent : colors.border },
            ]}
          >
            <Text style={{ color: negative ? colors.accent : colors.muted, fontSize: 16, fontWeight: '700' }}>
              +/−
            </Text>
          </Pressable>
        )}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={(t) => onChange(clean(t))}
          onFocus={() => reveal(inputRef.current)}
          placeholder={placeholder}
          placeholderTextColor={colors.placeholder}
          keyboardType={signed ? 'numbers-and-punctuation' : 'decimal-pad'}
          returnKeyType="done"
          style={[styles.input, { flex: 1, minWidth: 0, width: '100%' }]}
          accessibilityLabel={label}
        />
      </View>
    </View>
  );
}

/** A small field label, with an info button when there's more to explain. */
export function LabelRow({ label, info, style }: { label: string; info?: InfoKey; style?: ViewStyle }) {
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 }, style]}>
      <Text style={[styles.fieldLabel, { marginBottom: 0 }]}>{label}</Text>
      {info && <InfoButton topic={info} size={15} />}
    </View>
  );
}

/** The ⓘ button. Tapping it opens a short explanation in full sentences. */
export function InfoButton({ topic, size = 17 }: { topic: InfoKey; size?: number }) {
  const [open, setOpen] = useState(false);
  const entry: InfoEntry = INFO[topic];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`About ${entry.title}`}
        hitSlop={10}
        onPress={() => setOpen(true)}
      >
        <Ionicons name="information-circle-outline" size={size} color={colors.muted} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: space.xl }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: colors.card,
              borderRadius: radius.lg,
              borderWidth: 1,
              borderColor: colors.border,
              padding: space.xl,
              gap: space.md,
              width: '100%',
              maxWidth: 480,
              alignSelf: 'center',
            }}
          >
            <Text style={{ color: colors.text, fontSize: 19, fontWeight: '800' }}>{entry.title}</Text>
            {entry.body.map((p, i) => (
              <Text key={i} style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>
                {p}
              </Text>
            ))}
            {entry.equation && (
              <View style={{ backgroundColor: colors.cardAlt, borderRadius: radius.sm, padding: space.md, gap: 6 }}>
                <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
                  {entry.equation}
                </Text>
                {entry.vars?.map((v) => (
                  <Text key={v} style={{ color: colors.muted, fontSize: 13 }}>
                    {v}
                  </Text>
                ))}
              </View>
            )}
            <Button title="Got it" onPress={() => setOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

/**
 * A horizontal slider built from plain views, so it works on iPhone and in the
 * browser without a native module. Snaps to `step`.
 */
export function Slider({
  value,
  min,
  max,
  step,
  onChange,
  accessibilityLabel,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  accessibilityLabel: string;
}) {
  const trackRef = useRef<HostInstance>(null);
  const geom = useRef({ x: 0, w: 1 });
  const frac = (value - min) / (max - min);
  const setFromPage = (pageX: number) => {
    const f = Math.min(1, Math.max(0, (pageX - geom.current.x) / geom.current.w));
    const v = Math.round((min + f * (max - min)) / step) * step;
    if (v !== value) onChange(v);
  };
  const handle = (e: GestureResponderEvent) => setFromPage(e.nativeEvent.pageX);
  return (
    <View
      ref={trackRef}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) =>
        onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))
      }
      onLayout={() =>
        trackRef.current?.measure((_x, _y, w, _h, pageX) => {
          geom.current = { x: pageX, w: w || 1 };
        })
      }
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        // Re-measure in case the screen scrolled since layout.
        const pageX = e.nativeEvent.pageX;
        trackRef.current?.measure((_x, _y, w, _h, px) => {
          geom.current = { x: px, w: w || 1 };
          setFromPage(pageX);
        });
      }}
      onResponderMove={handle}
      style={{ height: 36, justifyContent: 'center' }}
    >
      <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.cardAlt }} />
      {/* Center mark for "even" */}
      <View
        style={{
          position: 'absolute',
          left: `${((0 - min) / (max - min)) * 100}%`,
          width: 2,
          height: 14,
          marginLeft: -1,
          backgroundColor: colors.faint,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: `${frac * 100}%`,
          width: 26,
          height: 26,
          marginLeft: -13,
          borderRadius: 13,
          backgroundColor: colors.accent,
          borderWidth: 3,
          borderColor: colors.bg,
        }}
      />
    </View>
  );
}

export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'neutral' | 'accent';

const tones = (): Record<Tone, { bg: string; fg: string }> => ({
  good: { bg: colors.goodSoft, fg: colors.good },
  warn: { bg: colors.warnSoft, fg: colors.warn },
  bad: { bg: colors.dangerSoft, fg: colors.danger },
  info: { bg: colors.infoSoft, fg: colors.info },
  neutral: { bg: colors.cardAlt, fg: colors.muted },
  accent: { bg: colors.accentSoft, fg: colors.accent },
});

export function Pill({ text, tone }: { text: string; tone: Tone }) {
  const t = tones()[tone];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <Text style={[styles.pillText, { color: t.fg }, shape.upper && { textTransform: 'uppercase', fontSize: 11 }]}>{text}</Text>
    </View>
  );
}

export function Stat({
  label,
  value,
  unit,
  sub,
  subTone,
  info,
}: {
  label: string;
  value: string;
  unit?: string;
  /** Small line under the number, e.g. "+3% in 3 months" */
  sub?: string;
  subTone?: 'good' | 'bad' | 'muted';
  info?: InfoKey;
}) {
  const subColor = subTone === 'good' ? colors.good : subTone === 'bad' ? colors.danger : colors.muted;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Text style={{ fontSize: 12, color: colors.muted }}>{label}</Text>
        {info && <InfoButton topic={info} size={14} />}
      </View>
      <Text style={{ fontSize: 20, fontWeight: '800', color: colors.text }}>
        {value}
        {unit ? <Text style={{ fontSize: 13, fontWeight: '600', color: colors.muted }}> {unit}</Text> : null}
      </Text>
      {sub ? <Text style={{ fontSize: 12, fontWeight: '600', color: subColor }}>{sub}</Text> : null}
    </View>
  );
}

export interface ChartPoint {
  /** Time in ms */
  t: number;
  v: number;
}

/**
 * Timeline chart: one dot per session, joined by a line, with time on the x
 * axis. Drawn with plain views (rotated thin bars for the line).
 */
export function LineChart({
  points,
  from,
  to,
  height = 130,
  formatValue = (v: number) => String(Math.round(v)),
}: {
  points: ChartPoint[];
  /** Start and end of the x axis in ms */
  from: number;
  to: number;
  height?: number;
  formatValue?: (v: number) => string;
}) {
  const [width, setWidth] = useState(0);
  const [draw] = useState(() => new Animated.Value(0));
  const labelW = 40;
  // Replay the draw-in whenever the data or range changes.
  React.useEffect(() => {
    if (!width) return;
    draw.setValue(0);
    Animated.timing(draw, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [draw, width, points.length, from, to]);
  const plotW = Math.max(0, width - labelW);
  const top = 8;
  const plotH = height - top - 18;

  const vals = points.map((p) => p.v);
  let lo = vals.length ? Math.min(...vals) : 0;
  let hi = vals.length ? Math.max(...vals) : 1;
  if (hi - lo < 1) {
    hi += 1;
    lo -= 1;
  }
  const pad = (hi - lo) * 0.12;
  lo -= pad;
  hi += pad;
  const span = Math.max(1, to - from);
  const xy = points.map((p) => ({
    x: labelW + ((p.t - from) / span) * plotW,
    y: top + (1 - (p.v - lo) / (hi - lo)) * plotH,
  }));
  const fmtDate = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <>
          {[0, 0.5, 1].map((f) => (
            <View key={f} style={{ position: 'absolute', left: labelW, right: 0, top: top + f * plotH, height: 1, backgroundColor: colors.border }} />
          ))}
          <Text style={chartLabel(top - 7)}>{formatValue(hi - pad)}</Text>
          <Text style={chartLabel(top + plotH - 7)}>{formatValue(lo + pad)}</Text>
          {/* Line and dots draw in from left to right. */}
          <Animated.View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              overflow: 'hidden',
              width: draw.interpolate({ inputRange: [0, 1], outputRange: [labelW, width + 8] }),
            }}
          >
            {xy.slice(1).map((b, i) => {
              const a = xy[i];
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const len = Math.sqrt(dx * dx + dy * dy);
              return (
                <View
                  key={`l${i}`}
                  style={{
                    position: 'absolute',
                    left: (a.x + b.x) / 2 - len / 2,
                    top: (a.y + b.y) / 2 - 1,
                    width: len,
                    height: 2,
                    backgroundColor: colors.accent,
                    opacity: 0.55,
                    transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
                  }}
                />
              );
            })}
            {xy.map((p, i) => {
              const last = i === xy.length - 1;
              const r = last ? 6 : 4;
              return (
                <View
                  key={`d${i}`}
                  style={{
                    position: 'absolute',
                    left: p.x - r,
                    top: p.y - r,
                    width: r * 2,
                    height: r * 2,
                    borderRadius: r,
                    backgroundColor: last ? colors.accent : colors.card,
                    borderWidth: 2,
                    borderColor: colors.accent,
                  }}
                />
              );
            })}
          </Animated.View>
          <Text style={{ position: 'absolute', left: labelW, top: height - 14, width: 90, fontSize: 10, color: colors.faint }}>
            {fmtDate(from)}
          </Text>
          <Text
            style={{ position: 'absolute', right: 0, top: height - 14, width: 90, fontSize: 10, color: colors.faint, textAlign: 'right' }}
          >
            {fmtDate(to)}
          </Text>
        </>
      )}
    </View>
  );
}

function chartLabel(top: number) {
  return { position: 'absolute' as const, left: 0, top, width: 36, fontSize: 10, color: colors.faint, textAlign: 'right' as const };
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

function makeStyles() {
  return StyleSheet.create({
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
  button: { paddingVertical: 13, paddingHorizontal: space.lg, borderRadius: radius.button, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '800' },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 13,
    borderRadius: radius.chip,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipText: { fontSize: 14, color: colors.text },
  segmented: { flexDirection: 'row', backgroundColor: colors.bg, borderRadius: radius.sm, padding: 3, borderWidth: 1, borderColor: colors.border },
  segment: { flex: 1, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center', borderRadius: Math.max(0, radius.sm - 2) },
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
}

/** Shared styles. Rebuilt in place when the theme changes. */
export const styles = makeStyles();
onThemeChange(() => Object.assign(styles, makeStyles()));


/**
 * Bar chart with labels under each bar. Bars grow up from zero when shown.
 * The last bar is in the accent color. With more bars than fit, it scrolls
 * sideways and starts at the newest end, so older weeks are a swipe away.
 */
export function BarChart({
  bars,
  height = 130,
  goal,
  formatValue = (v: number) => String(Math.round(v)),
  visible = 12,
}: {
  bars: { label: string; v: number }[];
  height?: number;
  /** Optional dashed line, e.g. your weekly average */
  goal?: number;
  formatValue?: (v: number) => string;
  /** How many bars fit on screen before it scrolls */
  visible?: number;
}) {
  const [grow] = useState(() => new Animated.Value(0));
  const [width, setWidth] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  React.useEffect(() => {
    grow.setValue(0);
    Animated.timing(grow, { toValue: 1, duration: 700, easing: Easing.out(Easing.back(1.2)), useNativeDriver: false }).start();
  }, [grow, bars.length]);
  const max = Math.max(1, goal ?? 0, ...bars.map((b) => b.v));
  const plotH = height - 30;
  const gap = 4;
  const barW = width ? (width - gap * (Math.min(visible, bars.length) - 1)) / Math.min(visible, bars.length) : 0;
  const contentW = bars.length * barW + (bars.length - 1) * gap;
  return (
    <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
          scrollEnabled={bars.length > visible}
        >
          <View style={{ width: contentW, height }}>
            {goal != null && goal > 0 && (
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 14 + plotH - (goal / max) * plotH,
                  borderTopWidth: 1,
                  borderStyle: 'dashed',
                  borderColor: colors.muted,
                }}
              />
            )}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: plotH + 14, gap }}>
              {bars.map((b, i) => {
                const h = (b.v / max) * plotH;
                const last = i === bars.length - 1;
                return (
                  <View key={i} style={{ width: barW, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                    {last && b.v > 0 && (
                      <Text style={{ fontSize: 10, color: colors.text, fontWeight: '700' }} numberOfLines={1}>
                        {formatValue(b.v)}
                      </Text>
                    )}
                    <Animated.View
                      style={{
                        width: '100%',
                        maxWidth: 28,
                        height: grow.interpolate({ inputRange: [0, 1], outputRange: [0, Math.max(b.v > 0 ? 3 : 0, h)] }),
                        borderTopLeftRadius: Math.min(6, radius.sm),
                        borderTopRightRadius: Math.min(6, radius.sm),
                        backgroundColor: last ? colors.accent : colors.cardAlt,
                        borderWidth: last ? 0 : 1,
                        borderColor: colors.border,
                      }}
                    />
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap, marginTop: 4 }}>
              {bars.map((b, i) => (
                <Text key={i} style={{ width: barW, fontSize: 9, color: colors.faint, textAlign: 'center' }} numberOfLines={1}>
                  {b.label}
                </Text>
              ))}
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

/** A number that counts up from 0 when it first shows. */
export function CountUp({ value, style }: { value: number; style?: object }) {
  const [shown, setShown] = useState(0);
  React.useEffect(() => {
    const v = new Animated.Value(0);
    const id = v.addListener(({ value: x }) => setShown(Math.round(x)));
    Animated.timing(v, { toValue: value, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [value]);
  return <Text style={style}>{shown}</Text>;
}

/**
 * Score ring made of dots, lit up to `score` out of 100 one after another.
 * No SVG needed, so it works the same on iPhone and in the browser.
 */
export function ScoreRing({ score, size = 112, color }: { score: number; size?: number; color: string }) {
  const n = 36;
  const [lit] = useState(() => new Animated.Value(0));
  React.useEffect(() => {
    lit.setValue(0);
    Animated.timing(lit, { toValue: score, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [lit, score]);
  const r = size / 2 - 6;
  return (
    <View style={{ width: size, height: size }}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        const at = ((i + 1) / n) * 100;
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: size / 2 + r * Math.cos(a) - 3.5,
              top: size / 2 + r * Math.sin(a) - 3.5,
              width: 7,
              height: 7,
              borderRadius: 3.5,
              backgroundColor: lit.interpolate({
                inputRange: [at - 3, at],
                outputRange: [colors.cardAlt, color],
                extrapolate: 'clamp',
              }),
            }}
          />
        );
      })}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <CountUp value={score} style={{ fontSize: size * 0.32, fontWeight: '900', color: colors.text }} />
      </View>
    </View>
  );
}

/**
 * A row you can swipe left to reveal a red Delete button, like iOS Mail.
 * Tapping the row while it's open closes it.
 */
export function SwipeRow({
  children,
  onDelete,
  deleteLabel = 'Delete',
}: {
  children: React.ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
}) {
  const W = 88;
  const [x] = useState(() => new Animated.Value(0));
  const [open, setOpen] = useState(false);
  // Where the row rests (0 or −W). Only read and written inside gesture handlers.
  const base = useRef(0);
  const snap = (to: number) => {
    base.current = to;
    setOpen(to !== 0);
    Animated.spring(x, { toValue: to, useNativeDriver: NATIVE, bounciness: 6 }).start();
  };
  // The handlers only touch `base` while a gesture runs, never during render.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      // Capture: take the gesture from the row's own tap handler once it's clearly a sideways swipe.
      onMoveShouldSetPanResponderCapture: (_e, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_e, g) => x.setValue(Math.min(0, Math.max(-W * 1.4, base.current + g.dx))),
      onPanResponderRelease: (_e, g) => snap(base.current + g.dx < -W / 2 ? -W : 0),
      onPanResponderTerminate: () => snap(0),
    })
  );
  return (
    <View style={{ overflow: 'hidden' }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={deleteLabel}
        onPress={() => {
          snap(0);
          onDelete();
        }}
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: W,
          backgroundColor: colors.danger,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name="trash" size={18} color="#fff" />
        <Text style={{ color: '#fff', fontWeight: '700', fontSize: 13 }}>{deleteLabel}</Text>
      </Pressable>
      <Animated.View
        {...responder.panHandlers}
        style={{ transform: [{ translateX: x }], backgroundColor: colors.card }}
        onTouchEnd={() => open && snap(0)}
      >
        {children}
      </Animated.View>
    </View>
  );
}

/** A bar that fills to `fraction` (0 to 1) with a springy animation. */
export function ProgressBar({ fraction, color }: { fraction: number; color?: string }) {
  const [fill] = useState(() => new Animated.Value(0));
  React.useEffect(() => {
    Animated.spring(fill, { toValue: fraction, useNativeDriver: false, bounciness: 8, speed: 6 }).start();
  }, [fill, fraction]);
  return (
    <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.cardAlt, overflow: 'hidden' }}>
      <Animated.View
        style={{
          height: '100%',
          borderRadius: 5,
          backgroundColor: color ?? colors.accent,
          width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'], extrapolate: 'clamp' }),
        }}
      />
    </View>
  );
}

/** One ring of dots that light up to `fraction` (0 to 1), one after another. */
export function DotRing({
  size,
  fraction,
  color,
  dots = 36,
  dot = 7,
}: {
  size: number;
  fraction: number;
  color: string;
  dots?: number;
  dot?: number;
}) {
  const [lit] = useState(() => new Animated.Value(0));
  React.useEffect(() => {
    lit.setValue(0);
    Animated.timing(lit, { toValue: Math.min(1, fraction), duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [lit, fraction]);
  const r = size / 2 - dot / 2 - 1;
  return (
    <View style={{ position: 'absolute', width: size, height: size }} pointerEvents="none">
      {Array.from({ length: dots }, (_, i) => {
        const a = (i / dots) * Math.PI * 2 - Math.PI / 2;
        const at = (i + 1) / dots;
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: size / 2 + r * Math.cos(a) - dot / 2,
              top: size / 2 + r * Math.sin(a) - dot / 2,
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: lit.interpolate({
                inputRange: [at - 0.03, at],
                outputRange: [dot < 5 ? 'rgba(0,0,0,0)' : colors.cardAlt, color],
                extrapolate: 'clamp',
              }),
            }}
          />
        );
      })}
    </View>
  );
}

/** Three nested rings, outside in, like Apple's Activity rings. */
export function ActivityRings({ rings, size = 132 }: { rings: { fraction: number; color: string }[]; size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {rings.map((r, i) => {
        const s = size - i * 30;
        return (
          <View key={i} style={{ position: 'absolute', left: (size - s) / 2, top: (size - s) / 2, width: s, height: s }}>
            <DotRing size={s} fraction={r.fraction} color={r.color} dots={Math.round(36 - i * 7)} dot={8} />
            {/* Past 100%: a second lap of small bright dots on top of the full ring. */}
            {r.fraction > 1 && (
              <DotRing size={s} fraction={r.fraction - 1} color={colors.text} dots={Math.round(36 - i * 7)} dot={3} />
            )}
          </View>
        );
      })}
    </View>
  );
}

const CONFETTI_COLORS = () => [colors.accent, colors.info, colors.good, colors.warn, colors.danger];

/** A burst of confetti that falls once and disappears. Mount with a new key to replay. */
export function Confetti({ count = 48 }: { count?: number }) {
  const [t] = useState(() => new Animated.Value(0));
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      x: Math.random(),
      drift: (Math.random() - 0.5) * 160,
      delay: Math.random() * 0.25,
      spin: (Math.random() - 0.5) * 1440,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      color: CONFETTI_COLORS()[i % 5],
    }))
  );
  const [done, setDone] = useState(false);
  React.useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 2200, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }).start(() => setDone(true));
  }, [t]);
  if (done) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 1000 }}>
      {pieces.map((p, i) => {
        const start = Math.min(0.9, p.delay);
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: `${p.x * 100}%`,
              top: -20,
              width: p.w,
              height: p.h,
              borderRadius: 2,
              backgroundColor: p.color,
              opacity: t.interpolate({ inputRange: [0, start, 0.85, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, 900] }) },
                { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, p.drift] }) },
                { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
              ],
            }}
          />
        );
      })}
    </View>
  );
}

