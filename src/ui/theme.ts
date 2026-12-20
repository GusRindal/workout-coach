// Themes. Each one sets colors and shapes (corner radius, button style). The
// app reads `colors`, `radius` and `shape` while rendering, and applyTheme()
// swaps their values in place; the app re-renders right after.

export interface ThemeColors {
  bg: string;
  card: string;
  cardAlt: string;
  text: string;
  muted: string;
  faint: string;
  border: string;
  accent: string;
  /** Text drawn on top of the accent color */
  onAccent: string;
  accentSoft: string;
  good: string;
  goodSoft: string;
  warn: string;
  warnSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  placeholder: string;
}

export interface Theme {
  id: string;
  name: string;
  /** One line shown under the name in the picker */
  vibe: string;
  dark: boolean;
  colors: Omit<ThemeColors, 'accentSoft' | 'goodSoft' | 'warnSoft' | 'dangerSoft' | 'infoSoft' | 'placeholder'>;
  radius: { sm: number; md: number; lg: number; button: number; chip: number };
  shape: {
    /** Thick bottom edge that makes buttons look pressable, like a game menu */
    buttonDepth: number;
    upper: boolean;
    titleWeight: '700' | '800' | '900';
    italicTitles: boolean;
  };
  /** A few headings reworded to match the theme */
  copy?: Partial<Record<CopyKey, string>>;
}

export type CopyKey = 'suggestion' | 'recent' | 'lifts' | 'pr' | 'streak' | 'readiness';

const DEFAULT_COPY: Record<CopyKey, string> = {
  suggestion: "TODAY'S SUGGESTION",
  recent: 'Recent workouts',
  lifts: 'Your lifts',
  pr: 'New record',
  streak: 'Weekly workout streak',
  readiness: 'Readiness',
};

const R = (sm: number, md: number, lg: number, button: number, chip: number) => ({ sm, md, lg, button, chip });
const SHAPE = { buttonDepth: 0, upper: false, titleWeight: '800' as const, italicTitles: false };

export const THEMES: Theme[] = [
  {
    id: 'volt',
    name: 'Volt',
    vibe: 'Dark gym, neon lime',
    dark: true,
    colors: {
      bg: '#0B0D10', card: '#15181D', cardAlt: '#1D2128', text: '#F2F4F7', muted: '#8B93A1', faint: '#5A6270',
      border: '#262B33', accent: '#D4FF3A', onAccent: '#0B0D10', good: '#3DDC84', warn: '#FFB020', danger: '#FF5A5F', info: '#6FA8FF',
    },
    radius: R(8, 12, 16, 12, 999),
    shape: SHAPE,
  },
  {
    id: 'apple-light',
    name: 'Cupertino',
    vibe: 'Clean iOS light',
    dark: false,
    colors: {
      bg: '#F2F2F7', card: '#FFFFFF', cardAlt: '#E9E9EE', text: '#000000', muted: '#6C6C70', faint: '#AEAEB2',
      border: '#E5E5EA', accent: '#007AFF', onAccent: '#FFFFFF', good: '#34C759', warn: '#FF9500', danger: '#FF3B30', info: '#5856D6',
    },
    radius: R(10, 12, 18, 14, 999),
    shape: { ...SHAPE, titleWeight: '700' },
  },
  {
    id: 'apple-dark',
    name: 'Midnight',
    vibe: 'iOS dark, true black',
    dark: true,
    colors: {
      bg: '#000000', card: '#1C1C1E', cardAlt: '#2C2C2E', text: '#FFFFFF', muted: '#8E8E93', faint: '#636366',
      border: '#2C2C2E', accent: '#0A84FF', onAccent: '#FFFFFF', good: '#30D158', warn: '#FF9F0A', danger: '#FF453A', info: '#BF5AF2',
    },
    radius: R(10, 12, 18, 14, 999),
    shape: { ...SHAPE, titleWeight: '700' },
  },
  {
    id: 'kudos',
    name: 'Kudos',
    vibe: 'Run-club orange, sharp corners',
    dark: false,
    colors: {
      bg: '#F5F4F2', card: '#FFFFFF', cardAlt: '#EDEBE8', text: '#242428', muted: '#6D6D78', faint: '#A8A8B0',
      border: '#E2E0DC', accent: '#FC5200', onAccent: '#FFFFFF', good: '#1E9E5A', warn: '#E58A00', danger: '#D93B30', info: '#2F6FDE',
    },
    radius: R(3, 4, 6, 4, 4),
    shape: { ...SHAPE, upper: true, titleWeight: '900' },
    copy: { recent: 'Recent activities', streak: 'Weekly workout streak' },
  },
  {
    id: 'battle-pass',
    name: 'Battle Pass',
    vibe: 'Purple lobby, legendary gold',
    dark: true,
    colors: {
      bg: '#120B2E', card: '#1E1450', cardAlt: '#2B1E6E', text: '#FFFFFF', muted: '#B9A8FF', faint: '#7D6BC2',
      border: '#3B2A8F', accent: '#FFD12E', onAccent: '#1A0F3D', good: '#5CFF7A', warn: '#FF9F1C', danger: '#FF4D6D', info: '#38D2FF',
    },
    radius: R(4, 6, 10, 6, 6),
    shape: { buttonDepth: 4, upper: true, titleWeight: '900', italicTitles: true },
    copy: { suggestion: 'DAILY QUEST', recent: 'Match history', lifts: 'Loadout', pr: 'VICTORY ROYALE', streak: 'Win streak', readiness: 'Shield' },
  },
  {
    id: 'brainrot',
    name: 'Brainrot',
    vibe: 'Max aura, zero chill',
    dark: true,
    colors: {
      bg: '#0A0A0A', card: '#151515', cardAlt: '#232323', text: '#F7F7F7', muted: '#B0B0B0', faint: '#6E6E6E',
      border: '#FF2BD655', accent: '#FF2BD6', onAccent: '#0A0A0A', good: '#B6FF00', warn: '#FFE600', danger: '#FF3B3B', info: '#00F0FF',
    },
    radius: R(14, 18, 26, 22, 999),
    shape: { buttonDepth: 3, upper: true, titleWeight: '900', italicTitles: false },
    copy: { suggestion: "TODAY'S AURA CHECK", recent: 'Recent grinds', lifts: 'Your gains', pr: 'W. HUGE W.', streak: 'Streak 🔥', readiness: 'Aura' },
  },
  {
    id: 'deep-sea',
    name: 'Deep Sea',
    vibe: 'Navy and bioluminescent teal',
    dark: true,
    colors: {
      bg: '#06141F', card: '#0C2232', cardAlt: '#123048', text: '#E8F6FF', muted: '#86A8BE', faint: '#4E6B80',
      border: '#17384F', accent: '#2EE6D6', onAccent: '#06141F', good: '#4BE38F', warn: '#FFC247', danger: '#FF6B6B', info: '#7FB8FF',
    },
    radius: R(10, 14, 20, 16, 999),
    shape: SHAPE,
  },
  {
    id: 'ember',
    name: 'Ember',
    vibe: 'Charcoal and fire',
    dark: true,
    colors: {
      bg: '#110C0A', card: '#1C1512', cardAlt: '#2A1F1A', text: '#FFF4EE', muted: '#B39A8C', faint: '#6E5A50',
      border: '#33261F', accent: '#FF6B2C', onAccent: '#110C0A', good: '#7BE37B', warn: '#FFC14D', danger: '#FF4F4F', info: '#FFA36B',
    },
    radius: R(6, 10, 14, 10, 10),
    shape: { ...SHAPE, titleWeight: '900' },
  },
  {
    id: 'matcha',
    name: 'Matcha',
    vibe: 'Soft green, rounded and calm',
    dark: false,
    colors: {
      bg: '#EEF2E8', card: '#FBFCF8', cardAlt: '#E1E8D8', text: '#1E2A1C', muted: '#5F6E5A', faint: '#9AA894',
      border: '#D6DFCC', accent: '#3F8F4A', onAccent: '#FFFFFF', good: '#2E8B57', warn: '#C98A1B', danger: '#C8463D', info: '#3F7FA6',
    },
    radius: R(14, 18, 24, 999, 999),
    shape: { ...SHAPE, titleWeight: '700' },
  },
  {
    id: 'paper',
    name: 'Paper',
    vibe: 'Black ink, square, editorial',
    dark: false,
    colors: {
      bg: '#F3EEE4', card: '#FFFCF5', cardAlt: '#E9E2D4', text: '#141414', muted: '#5E5A52', faint: '#9C968A',
      border: '#141414', accent: '#141414', onAccent: '#F3EEE4', good: '#2C7A3F', warn: '#B5770E', danger: '#B3261E', info: '#1F4E99',
    },
    radius: R(0, 0, 0, 0, 0),
    shape: { ...SHAPE, upper: true, titleWeight: '900' },
  },
  {
    id: 'paper-dark',
    name: 'Paper Dark',
    vibe: 'White ink on charcoal, square',
    dark: true,
    colors: {
      bg: '#141311', card: '#1C1A17', cardAlt: '#26231F', text: '#EFE9DD', muted: '#A39C8E', faint: '#6B655A',
      border: '#EFE9DD', accent: '#EFE9DD', onAccent: '#141311', good: '#7CC48A', warn: '#E3B35A', danger: '#E5766B', info: '#8FB3E8',
    },
    radius: R(0, 0, 0, 0, 0),
    shape: { ...SHAPE, upper: true, titleWeight: '900' },
  },
];

function soft(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

function fullColors(t: Theme): ThemeColors {
  const c = t.colors;
  const a = t.dark ? 0.14 : 0.12;
  return {
    ...c,
    accentSoft: soft(c.accent, t.dark ? 0.13 : 0.1),
    goodSoft: soft(c.good, a),
    warnSoft: soft(c.warn, a),
    dangerSoft: soft(c.danger, a),
    infoSoft: soft(c.info, a),
    placeholder: c.faint,
  };
}

export const colors: ThemeColors = fullColors(THEMES[0]);
export const radius = { ...THEMES[0].radius };
export const shape = { ...THEMES[0].shape, dark: true };
let currentCopy: Record<CopyKey, string> = { ...DEFAULT_COPY };
let currentId = THEMES[0].id;
/** The theme in use right now */
export const themeId = () => currentId;

/** A heading in the current theme's words. */
export function copy(key: CopyKey) {
  return currentCopy[key];
}

const listeners = new Set<() => void>();
/** Lets style sheets rebuild when the theme changes. */
export function onThemeChange(fn: () => void) {
  listeners.add(fn);
}

/** Switches the whole look in place. Cheap to call every render: does nothing if unchanged. */
export function applyTheme(id: string | undefined) {
  const t = THEMES.find((x) => x.id === id) ?? THEMES[0];
  if (t.id === currentId) return;
  currentId = t.id;
  Object.assign(colors, fullColors(t));
  Object.assign(radius, t.radius);
  Object.assign(shape, t.shape, { dark: t.dark });
  currentCopy = { ...DEFAULT_COPY, ...(t.copy ?? {}) };
  listeners.forEach((fn) => fn());
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export function formatDay(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

/** Local calendar date (YYYY-MM-DD) of an ISO timestamp. */
export function localDateKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "just now", "12 min ago", "3 h ago", "2 days ago" */
export function timeAgo(iso: string, now = Date.now()) {
  const min = Math.round((now - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
