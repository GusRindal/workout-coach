import { mockHealthSource } from './mockHealthSource';
import { HealthSource } from './types';

// The one place that decides where health data comes from.
// Today: demo data everywhere.
// Milestone 3: on iOS, return a HealthKit-backed source (react-native-healthkit)
// and keep the demo source for web, e.g.
//   export const health = Platform.OS === 'ios' ? healthKitSource : mockHealthSource;
export const health: HealthSource = mockHealthSource;

export * from './types';
