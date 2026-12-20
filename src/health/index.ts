import { platformHealthSource } from './platform';
import { HealthSource } from './types';

// The one place that decides where health data comes from. Metro resolves
// ./platform to platform.ios.ts on iPhone (Apple Health) and platform.ts
// everywhere else (demo data), so screens never care which one they get.
export const health: HealthSource = platformHealthSource;

/** True when the app is reading real Apple Health data rather than demo data. */
export const usingRealHealthData = health.name === 'Apple Health';

export * from './types';
