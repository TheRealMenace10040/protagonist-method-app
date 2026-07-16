import type { ArcId, SplitTypeOrRest } from '../types/database';

export type ArcName = 'AWAKENING' | 'POWERUP' | 'FINAL_FORM';

export interface ArcTheme {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
}

export interface ArcDefinition {
  id: ArcId;
  name: ArcName;
  label: string;
  dayRange: readonly [number, number];
  theme: ArcTheme;
  /** Multiplier applied to a user's Episode 1 benchmark to compute this Arc's Rep Promise goal. */
  repPromiseMultiplier: number;
  dropSetsEnabled: boolean;
  holdsEnabled: boolean;
  nutrition: {
    /** kcal added to (or, if negative, subtracted from) the user's Episode 1 maintenance estimate. */
    calorieAdjustment: number;
    proteinGramsPerKg: number;
  };
}

export const ARCS: Readonly<Record<ArcId, ArcDefinition>> = {
  1: {
    id: 1,
    name: 'AWAKENING',
    label: 'Arc I — Awakening',
    dayRange: [1, 30],
    theme: {
      primary: '#2563eb',
      secondary: '#1e3a8a',
      accent: '#60a5fa',
      background: '#0b1220',
    },
    repPromiseMultiplier: 0.8,
    dropSetsEnabled: false,
    holdsEnabled: false,
    nutrition: { calorieAdjustment: 0, proteinGramsPerKg: 1.6 },
  },
  2: {
    id: 2,
    name: 'POWERUP',
    label: 'Arc II — Powerup',
    dayRange: [31, 60],
    theme: {
      primary: '#d97706',
      secondary: '#92400e',
      accent: '#fbbf24',
      background: '#1a1206',
    },
    repPromiseMultiplier: 1.0,
    dropSetsEnabled: true,
    holdsEnabled: false,
    nutrition: { calorieAdjustment: 200, proteinGramsPerKg: 1.8 },
  },
  3: {
    id: 3,
    name: 'FINAL_FORM',
    label: 'Arc III — Final Form',
    dayRange: [61, 90],
    theme: {
      primary: '#dc2626',
      secondary: '#7f1d1d',
      accent: '#f87171',
      background: '#1a0a0a',
    },
    repPromiseMultiplier: 1.2,
    dropSetsEnabled: true,
    holdsEnabled: true,
    nutrition: { calorieAdjustment: -150, proteinGramsPerKg: 2.0 },
  },
} as const;

const SPLIT_CYCLE: readonly SplitTypeOrRest[] = ['PUSH', 'PULL', 'LEGS', 'REST'] as const;

export interface ProgramDayState {
  day: number;
  arc: ArcDefinition;
  /** 1-30, the user's position within the current Arc. */
  arcDayNumber: number;
  /** 1-13, the user's position across the full 90-day program. */
  weekNumber: number;
  splitType: SplitTypeOrRest;
  isRestDay: boolean;
}

export function arcForDay(day: number): ArcDefinition {
  if (day <= 30) return ARCS[1];
  if (day <= 60) return ARCS[2];
  return ARCS[3];
}

export function deriveProgramState(day: number): ProgramDayState {
  if (!Number.isInteger(day) || day < 1 || day > 90) {
    throw new RangeError(`day must be an integer between 1 and 90, received ${day}`);
  }

  const arc = arcForDay(day);
  const arcDayNumber = day - arc.dayRange[0] + 1;
  const weekNumber = Math.ceil(day / 7);
  const splitType = SPLIT_CYCLE[(day - 1) % SPLIT_CYCLE.length];

  return {
    day,
    arc,
    arcDayNumber,
    weekNumber,
    splitType,
    isRestDay: splitType === 'REST',
  };
}

/** Derives the user's current program day (1-90, clamped) from their start date. */
export function dayNumberFromStartDate(programStartDate: string, today: Date = new Date()): number {
  // Compare calendar dates (Y/M/D), not instants — parsing "YYYY-MM-DD" as UTC while
  // reading "today" from local wall-clock time causes an off-by-one near midnight
  // in timezones ahead of/behind UTC. Building both sides from UTC(y, m, d) sidesteps that.
  const [startYear, startMonth, startDay] = programStartDate.split('-').map(Number);
  const startUTC = Date.UTC(startYear, startMonth - 1, startDay);
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const msPerDay = 24 * 60 * 60 * 1000;
  const diffDays = Math.round((todayUTC - startUTC) / msPerDay);
  const day = diffDays + 1;
  return Math.min(90, Math.max(1, day));
}
