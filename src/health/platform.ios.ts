import { healthKitSource } from './healthKit.ios';
import { HealthSource } from './types';

// iPhone: real Apple Health data.
export const platformHealthSource: HealthSource = healthKitSource;
