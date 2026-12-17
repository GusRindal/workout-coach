export const colors = {
  bg: '#F4F5F7',
  card: '#FFFFFF',
  text: '#15181D',
  muted: '#6B7280',
  border: '#E3E5E9',
  accent: '#2F6FED',
  accentSoft: '#E6EEFE',
  good: '#1E9E5A',
  goodSoft: '#E3F5EB',
  warn: '#C77700',
  warnSoft: '#FDF1DE',
  danger: '#C8372D',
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
