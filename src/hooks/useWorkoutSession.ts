import { useMemo, useReducer } from 'react';
import type { ArcDefinition } from '../lib/programState';
import {
  DROP_SET_EXERCISES,
  holdExerciseForSplit,
  primaryExercisesForSplit,
  type PrimaryExerciseDefinition,
} from '../data/exercises';
import type { SplitType } from '../types/database';

export type ExerciseStatus =
  | 'LOCKED_IN_PROGRESS' // main sets still being logged, Rep Promise not yet met
  | 'AWAITING_DROP_SET' // Rep Promise met, drop set still required (Arc II/III)
  | 'COMPLETE';

export interface SetEntry {
  setNumber: number;
  isBonusSet: boolean;
  actualReps: number | null;
}

export interface DropSetState {
  slug: string;
  name: string;
  targetReps: number;
  actualReps: number | null;
  completed: boolean;
}

export interface HoldState {
  slug: string;
  name: string;
  targetSeconds: number;
  actualSeconds: number | null;
  completed: boolean;
}

export interface ExerciseSessionState {
  slug: string;
  name: string;
  splitType: SplitType;
  sets: SetEntry[];
  /** Total reps (across all logged sets, including bonus sets) required to keep the Rep Promise. */
  repPromiseGoal: number;
  repPromiseMet: boolean;
  dropSetEnabled: boolean;
  dropSet: DropSetState | null;
  status: ExerciseStatus;
}

export interface WorkoutSessionState {
  day: number;
  splitType: SplitType;
  arc: ArcDefinition;
  exercises: ExerciseSessionState[];
  hold: HoldState | null;
  activeExerciseIndex: number;
  sessionComplete: boolean;
}

export type BenchmarkMap = Readonly<Record<string, number>>;

type Action =
  | { type: 'LOG_SET_REPS'; exerciseSlug: string; setNumber: number; reps: number }
  | { type: 'ADD_BONUS_SET'; exerciseSlug: string }
  | { type: 'LOG_DROP_SET_REPS'; exerciseSlug: string; reps: number }
  | { type: 'FINISH_EXERCISE'; exerciseSlug: string }
  | { type: 'LOG_HOLD_SECONDS'; seconds: number }
  | { type: 'ADVANCE_TO_NEXT_EXERCISE' };

function repPromiseGoalFor(benchmarkMaxReps: number, multiplier: number): number {
  return Math.max(1, Math.ceil(benchmarkMaxReps * multiplier));
}

function sumReps(sets: SetEntry[]): number {
  return sets.reduce((total, set) => total + (set.actualReps ?? 0), 0);
}

function buildInitialExercise(
  def: PrimaryExerciseDefinition,
  arc: ArcDefinition,
  benchmarks: BenchmarkMap
): ExerciseSessionState {
  const baseSets = def.setsByArc[arc.id] ?? 3;
  const benchmarkReps = benchmarks[def.slug] ?? baseSets * 8; // sane fallback if no Episode 1 benchmark was recorded
  const repPromiseGoal = repPromiseGoalFor(benchmarkReps, arc.repPromiseMultiplier);
  const dropSetEnabled = arc.dropSetsEnabled;
  const dropSetDef = DROP_SET_EXERCISES[def.dropSetSlug];

  return {
    slug: def.slug,
    name: def.name,
    splitType: def.splitType,
    sets: Array.from({ length: baseSets }, (_, i) => ({
      setNumber: i + 1,
      isBonusSet: false,
      actualReps: null,
    })),
    repPromiseGoal,
    repPromiseMet: false,
    dropSetEnabled,
    dropSet: dropSetEnabled
      ? {
          slug: dropSetDef.slug,
          name: dropSetDef.name,
          targetReps: Math.ceil(repPromiseGoal * 0.5),
          actualReps: null,
          completed: false,
        }
      : null,
    status: 'LOCKED_IN_PROGRESS',
  };
}

export function buildInitialSessionState(
  day: number,
  splitType: SplitType,
  arc: ArcDefinition,
  benchmarks: BenchmarkMap
): WorkoutSessionState {
  const exercises = primaryExercisesForSplit(splitType, arc.id).map((def) =>
    buildInitialExercise(def, arc, benchmarks)
  );

  const holdDef = arc.holdsEnabled ? holdExerciseForSplit(splitType, arc.id) : null;
  const hold: HoldState | null = holdDef
    ? {
        slug: holdDef.slug,
        name: holdDef.name,
        targetSeconds: holdDef.secondsByArc[arc.id] ?? 30,
        actualSeconds: null,
        completed: false,
      }
    : null;

  return {
    day,
    splitType,
    arc,
    exercises,
    hold,
    activeExerciseIndex: 0,
    sessionComplete: false,
  };
}

function resolveExerciseStatus(exercise: ExerciseSessionState): ExerciseStatus {
  if (!exercise.repPromiseMet) return 'LOCKED_IN_PROGRESS';
  if (exercise.dropSet && !exercise.dropSet.completed) return 'AWAITING_DROP_SET';
  return 'COMPLETE';
}

function updateExercise(
  state: WorkoutSessionState,
  slug: string,
  updater: (exercise: ExerciseSessionState) => ExerciseSessionState
): WorkoutSessionState {
  return {
    ...state,
    exercises: state.exercises.map((ex) => (ex.slug === slug ? updater(ex) : ex)),
  };
}

function sessionReducer(state: WorkoutSessionState, action: Action): WorkoutSessionState {
  switch (action.type) {
    case 'LOG_SET_REPS': {
      return updateExercise(state, action.exerciseSlug, (exercise) => {
        const sets = exercise.sets.map((set) =>
          set.setNumber === action.setNumber ? { ...set, actualReps: Math.max(0, action.reps) } : set
        );
        const repPromiseMet = sumReps(sets) >= exercise.repPromiseGoal;
        const next: ExerciseSessionState = { ...exercise, sets, repPromiseMet };
        return { ...next, status: resolveExerciseStatus(next) };
      });
    }

    case 'ADD_BONUS_SET': {
      return updateExercise(state, action.exerciseSlug, (exercise) => {
        if (exercise.repPromiseMet) return exercise; // promise already kept, no bonus set needed
        const nextSetNumber = exercise.sets.length + 1;
        return {
          ...exercise,
          sets: [...exercise.sets, { setNumber: nextSetNumber, isBonusSet: true, actualReps: null }],
        };
      });
    }

    case 'LOG_DROP_SET_REPS': {
      return updateExercise(state, action.exerciseSlug, (exercise) => {
        if (!exercise.dropSet) return exercise;
        const dropSet: DropSetState = {
          ...exercise.dropSet,
          actualReps: Math.max(0, action.reps),
        };
        return { ...exercise, dropSet };
      });
    }

    case 'FINISH_EXERCISE': {
      return updateExercise(state, action.exerciseSlug, (exercise) => {
        if (!exercise.repPromiseMet) return exercise; // can't finish until the Rep Promise is kept
        const dropSet =
          exercise.dropSet && exercise.dropSet.actualReps !== null
            ? { ...exercise.dropSet, completed: true }
            : exercise.dropSet;
        const next: ExerciseSessionState = { ...exercise, dropSet };
        return { ...next, status: resolveExerciseStatus(next) };
      });
    }

    case 'LOG_HOLD_SECONDS': {
      if (!state.hold) return state;
      return {
        ...state,
        hold: {
          ...state.hold,
          actualSeconds: Math.max(0, action.seconds),
          completed: action.seconds >= state.hold.targetSeconds,
        },
      };
    }

    case 'ADVANCE_TO_NEXT_EXERCISE': {
      const allExercisesComplete = state.exercises.every((ex) => ex.status === 'COMPLETE');
      const holdSatisfied = !state.hold || state.hold.completed;
      const nextIndex = Math.min(state.activeExerciseIndex + 1, state.exercises.length - 1);
      return {
        ...state,
        activeExerciseIndex: nextIndex,
        sessionComplete: allExercisesComplete && holdSatisfied,
      };
    }

    default:
      return state;
  }
}

export interface UseWorkoutSessionResult {
  state: WorkoutSessionState;
  logSetReps: (exerciseSlug: string, setNumber: number, reps: number) => void;
  addBonusSet: (exerciseSlug: string) => void;
  logDropSetReps: (exerciseSlug: string, reps: number) => void;
  finishExercise: (exerciseSlug: string) => void;
  logHoldSeconds: (seconds: number) => void;
  advanceToNextExercise: () => void;
}

export function useWorkoutSession(
  day: number,
  splitType: SplitType,
  arc: ArcDefinition,
  benchmarks: BenchmarkMap,
  /** A previously-persisted session for this exact day, if one was saved. Only read on mount. */
  persistedState?: WorkoutSessionState | null
): UseWorkoutSessionResult {
  const [state, dispatch] = useReducer(
    sessionReducer,
    { day, splitType, arc, benchmarks, persistedState },
    (init) =>
      init.persistedState ?? buildInitialSessionState(init.day, init.splitType, init.arc, init.benchmarks)
  );

  return useMemo(
    () => ({
      state,
      logSetReps: (exerciseSlug, setNumber, reps) =>
        dispatch({ type: 'LOG_SET_REPS', exerciseSlug, setNumber, reps }),
      addBonusSet: (exerciseSlug) => dispatch({ type: 'ADD_BONUS_SET', exerciseSlug }),
      logDropSetReps: (exerciseSlug, reps) => dispatch({ type: 'LOG_DROP_SET_REPS', exerciseSlug, reps }),
      finishExercise: (exerciseSlug) => dispatch({ type: 'FINISH_EXERCISE', exerciseSlug }),
      logHoldSeconds: (seconds) => dispatch({ type: 'LOG_HOLD_SECONDS', seconds }),
      advanceToNextExercise: () => dispatch({ type: 'ADVANCE_TO_NEXT_EXERCISE' }),
    }),
    [state]
  );
}
