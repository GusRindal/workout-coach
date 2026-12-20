import { mockHealthSource } from './mockHealthSource';
import { HealthSource } from './types';

// Web (and anything that isn't iOS): demo data. On iPhone, Metro loads
// platform.ios.ts instead, which reads Apple Health.
export const platformHealthSource: HealthSource = mockHealthSource;
