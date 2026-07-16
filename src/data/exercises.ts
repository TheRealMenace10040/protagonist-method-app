import type { ArcId } from '../types/database';
import type { SplitType } from '../types/database';

export interface PrimaryExerciseDefinition {
  slug: string;
  name: string;
  splitType: SplitType;
  /** Slug of the easier bodyweight variant triggered as a Bodyweight Drop Set. */
  dropSetSlug: string;
  /** Per-Arc set count. Absent Arc keys mean the exercise isn't programmed that Arc. */
  setsByArc: Partial<Record<ArcId, number>>;
}

export interface DropSetExerciseDefinition {
  slug: string;
  name: string;
  splitType: SplitType;
}

export interface HoldExerciseDefinition {
  slug: string;
  name: string;
  splitType: SplitType;
  /** Target hold duration in seconds, per Arc. Only Arc 3 (Final Form) uses these. */
  secondsByArc: Partial<Record<ArcId, number>>;
}

export const PRIMARY_EXERCISES: readonly PrimaryExerciseDefinition[] = [
  {
    slug: 'pushups',
    name: 'Push-ups',
    splitType: 'PUSH',
    dropSetSlug: 'knee-pushups',
    setsByArc: { 1: 3, 2: 4, 3: 4 },
  },
  {
    slug: 'pike-pushups',
    name: 'Pike Push-ups',
    splitType: 'PUSH',
    dropSetSlug: 'incline-pushups',
    setsByArc: { 1: 3, 2: 3, 3: 4 },
  },
  {
    slug: 'triceps-dips',
    name: 'Triceps Dips',
    splitType: 'PUSH',
    dropSetSlug: 'bent-knee-dips',
    setsByArc: { 2: 3, 3: 3 },
  },
  {
    slug: 'pullups',
    name: 'Pull-ups',
    splitType: 'PULL',
    dropSetSlug: 'negative-pullups',
    setsByArc: { 1: 3, 2: 4, 3: 4 },
  },
  {
    slug: 'inverted-rows',
    name: 'Inverted Rows',
    splitType: 'PULL',
    dropSetSlug: 'incline-inverted-rows',
    setsByArc: { 1: 3, 2: 3, 3: 4 },
  },
  {
    slug: 'chinups',
    name: 'Chin-ups',
    splitType: 'PULL',
    dropSetSlug: 'negative-chinups',
    setsByArc: { 2: 3, 3: 3 },
  },
  {
    slug: 'bodyweight-squats',
    name: 'Bodyweight Squats',
    splitType: 'LEGS',
    dropSetSlug: 'chair-squats',
    setsByArc: { 1: 3, 2: 4, 3: 4 },
  },
  {
    slug: 'walking-lunges',
    name: 'Walking Lunges',
    splitType: 'LEGS',
    dropSetSlug: 'stationary-lunges',
    setsByArc: { 1: 3, 2: 3, 3: 4 },
  },
  {
    slug: 'glute-bridges',
    name: 'Glute Bridges',
    splitType: 'LEGS',
    dropSetSlug: 'single-leg-glute-bridges',
    setsByArc: { 2: 3, 3: 3 },
  },
] as const;

export const DROP_SET_EXERCISES: Readonly<Record<string, DropSetExerciseDefinition>> = {
  'knee-pushups': { slug: 'knee-pushups', name: 'Knee Push-ups', splitType: 'PUSH' },
  'incline-pushups': { slug: 'incline-pushups', name: 'Incline Push-ups', splitType: 'PUSH' },
  'bent-knee-dips': { slug: 'bent-knee-dips', name: 'Bent-Knee Bench Dips', splitType: 'PUSH' },
  'negative-pullups': { slug: 'negative-pullups', name: 'Negative Pull-ups', splitType: 'PULL' },
  'incline-inverted-rows': { slug: 'incline-inverted-rows', name: 'Incline Inverted Rows', splitType: 'PULL' },
  'negative-chinups': { slug: 'negative-chinups', name: 'Negative Chin-ups', splitType: 'PULL' },
  'chair-squats': { slug: 'chair-squats', name: 'Chair-Assisted Squats', splitType: 'LEGS' },
  'stationary-lunges': { slug: 'stationary-lunges', name: 'Stationary Lunges', splitType: 'LEGS' },
  'single-leg-glute-bridges': { slug: 'single-leg-glute-bridges', name: 'Single-Leg Glute Bridges', splitType: 'LEGS' },
} as const;

export const HOLD_EXERCISES: readonly HoldExerciseDefinition[] = [
  { slug: 'plank-hold', name: 'Plank Hold', splitType: 'PUSH', secondsByArc: { 3: 60 } },
  { slug: 'dead-hang', name: 'Dead Hang', splitType: 'PULL', secondsByArc: { 3: 45 } },
  { slug: 'wall-sit', name: 'Wall Sit', splitType: 'LEGS', secondsByArc: { 3: 60 } },
] as const;

export function primaryExercisesForSplit(splitType: SplitType, arc: ArcId): PrimaryExerciseDefinition[] {
  return PRIMARY_EXERCISES.filter((ex) => ex.splitType === splitType && ex.setsByArc[arc] !== undefined);
}

export function holdExerciseForSplit(splitType: SplitType, arc: ArcId): HoldExerciseDefinition | null {
  const hold = HOLD_EXERCISES.find((ex) => ex.splitType === splitType);
  if (!hold || hold.secondsByArc[arc] === undefined) return null;
  return hold;
}
