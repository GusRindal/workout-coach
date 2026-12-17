// Dark theme with a "volt" accent. Gym apps are mostly used in dim gyms and late
// at night, and a bright accent makes the one important number on each screen pop.

export const colors = {
  bg: '#0B0D10',
  card: '#15181D',
  cardAlt: '#1D2128',
  text: '#F2F4F7',
  muted: '#8B93A1',
  faint: '#5A6270',
  border: '#262B33',
  accent: '#D4FF3A',
  /** Text drawn on top of the accent color */
  onAccent: '#0B0D10',
  accentSoft: 'rgba(212, 255, 58, 0.12)',
  good: '#3DDC84',
  goodSoft: 'rgba(61, 220, 132, 0.14)',
  warn: '#FFB020',
  warnSoft: 'rgba(255, 176, 32, 0.14)',
  danger: '#FF5A5F',
  dangerSoft: 'rgba(255, 90, 95, 0.14)',
  info: '#6FA8FF',
  infoSoft: 'rgba(111, 168, 255, 0.14)',
  placeholder: '#5A6270',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { sm: 8, md: 12, lg: 16 };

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
