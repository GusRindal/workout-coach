import { LiftStatus } from '@/logic/trend';
import { Tone } from './components';

/** Pill text and color for each lift status. */
export const STATUS_PILL: Record<LiftStatus, { text: string; tone: Tone }> = {
  new: { text: 'Not enough data', tone: 'neutral' },
  paused: { text: 'Paused', tone: 'info' },
  progressing: { text: 'Progressing', tone: 'good' },
  holding: { text: 'Holding', tone: 'info' },
  stalled: { text: 'Stalled', tone: 'warn' },
  dropping: { text: 'Dropping', tone: 'bad' },
};
