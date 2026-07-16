import type { WorkoutSessionState } from '../hooks/useWorkoutSession';

const PROFILE_KEY = 'protagonist:profile:v1';
const COMPLETED_DAYS_KEY = 'protagonist:completedDays:v1';
const sessionKey = (day: number) => `protagonist:session:v1:${day}`;

export interface UserProfile {
  displayName: string;
  programStartDate: string; // ISO date, e.g. "2026-07-15"
  /** Episode 1 benchmark max reps, keyed by exercise slug. */
  benchmarks: Record<string, number>;
}

function readJSON<T>(key: string): T | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function loadProfile(): UserProfile | null {
  return readJSON<UserProfile>(PROFILE_KEY);
}

export function saveProfile(profile: UserProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function clearProfile(): void {
  localStorage.removeItem(PROFILE_KEY);
}

export function loadSessionState(day: number): WorkoutSessionState | null {
  return readJSON<WorkoutSessionState>(sessionKey(day));
}

export function saveSessionState(day: number, state: WorkoutSessionState): void {
  localStorage.setItem(sessionKey(day), JSON.stringify(state));
}

export function loadCompletedDays(): number[] {
  return readJSON<number[]>(COMPLETED_DAYS_KEY) ?? [];
}

export function markDayComplete(day: number): void {
  const days = new Set(loadCompletedDays());
  days.add(day);
  localStorage.setItem(COMPLETED_DAYS_KEY, JSON.stringify(Array.from(days).sort((a, b) => a - b)));
}
