// ============================================================================
// Type-safe mirror of db/schema.sql. Keep these in sync with the migration —
// if you add a column there, add it here in the same commit.
// ============================================================================

export type ArcId = 1 | 2 | 3;
export type SplitType = 'PUSH' | 'PULL' | 'LEGS';
export type SplitTypeOrRest = SplitType | 'REST';
export type ExerciseCategory = 'PRIMARY' | 'DROP_SET' | 'HOLD';
export type DailyLogStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETE';
export type BeyondPlusUltraLoopType = 'REP_PROMISE' | 'DROP_SET' | 'HOLD';
export type BeyondPlusUltraStatus = 'ACTIVE' | 'COMPLETED' | 'FAILED';

export interface User {
  id: string;
  email: string;
  displayName: string;
  programStartDate: string; // ISO date, e.g. "2026-07-15"
  createdAt: string; // ISO timestamp
}

export interface Exercise {
  id: string;
  slug: string;
  name: string;
  splitType: SplitType;
  category: ExerciseCategory;
  dropSetExerciseId: string | null;
  createdAt: string;
}

export interface ArcExerciseConfig {
  id: string;
  arc: ArcId;
  exerciseId: string;
  baseSets: number;
  repPromiseMultiplier: number;
  dropSetEnabled: boolean;
  holdSecondsTarget: number | null;
}

export interface Episode1Benchmark {
  id: string;
  userId: string;
  exerciseId: string;
  maxReps: number | null;
  maxHoldSeconds: number | null;
  recordedAt: string;
}

export interface DailyLog {
  id: string;
  userId: string;
  dayNumber: number; // 1-90
  arc: ArcId;
  splitType: SplitTypeOrRest;
  status: DailyLogStatus;
  startedAt: string | null;
  completedAt: string | null;
}

export interface ExerciseLog {
  id: string;
  dailyLogId: string;
  exerciseId: string;
  setNumber: number;
  isBonusSet: boolean;
  targetReps: number | null;
  actualReps: number | null;
  repPromiseGoal: number | null;
  repPromiseMet: boolean;
  holdSecondsActual: number | null;
  createdAt: string;
}

export interface BeyondPlusUltraState {
  id: string;
  userId: string;
  dailyLogId: string;
  exerciseId: string;
  loopType: BeyondPlusUltraLoopType;
  status: BeyondPlusUltraStatus;
  targetValue: number;
  actualValue: number | null;
  startedAt: string;
  completedAt: string | null;
}

export interface NutritionTargets {
  id: string;
  userId: string;
  arc: ArcId;
  dailyCalories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
}
