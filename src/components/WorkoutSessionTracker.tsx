import React, { useEffect, useState } from 'react';
import { useProgramState } from '../hooks/useProgramState';
import {
  useWorkoutSession,
  type BenchmarkMap,
  type ExerciseSessionState,
  type HoldState,
  type WorkoutSessionState,
} from '../hooks/useWorkoutSession';

export interface WorkoutSessionTrackerProps {
  /** 1-90. Which day of the program this session is for. */
  day: number;
  /** Episode 1 benchmark max reps, keyed by exercise slug (e.g. { pushups: 22 }). */
  benchmarks: BenchmarkMap;
  /** A previously-persisted session for this exact day, if one was saved. Only read on mount. */
  initialState?: WorkoutSessionState | null;
  /** Called after every set/drop-set/hold log so the host app can persist progress. */
  onStateChange?: (state: WorkoutSessionState) => void;
  /** Called once every exercise (and the hold, if any) is complete for the day. */
  onSessionComplete?: () => void;
}

export function WorkoutSessionTracker({
  day,
  benchmarks,
  initialState,
  onStateChange,
  onSessionComplete,
}: WorkoutSessionTrackerProps) {
  const programState = useProgramState(day);
  const { arc, splitType, isRestDay, arcDayNumber, weekNumber } = programState;

  if (isRestDay || splitType === 'REST') {
    return (
      <div style={pageStyle(arc.theme.background)}>
        <SessionHeader
          dayLabel={`Day ${day} of 90`}
          arcLabel={arc.label}
          splitLabel="Rest Day"
          weekNumber={weekNumber}
          theme={arc.theme}
        />
        <div style={{ ...cardStyle(arc.theme), textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <p style={{ fontSize: '1.1rem', margin: 0, color: '#e5e7eb' }}>
            Recovery is part of the method. No session today — Arc {arc.id} resumes tomorrow.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ActiveWorkoutTracker
      day={day}
      arcDayNumber={arcDayNumber}
      weekNumber={weekNumber}
      splitType={splitType}
      arc={arc}
      benchmarks={benchmarks}
      initialState={initialState}
      onStateChange={onStateChange}
      onSessionComplete={onSessionComplete}
    />
  );
}

function ActiveWorkoutTracker({
  day,
  arcDayNumber,
  weekNumber,
  splitType,
  arc,
  benchmarks,
  initialState,
  onStateChange,
  onSessionComplete,
}: {
  day: number;
  arcDayNumber: number;
  weekNumber: number;
  splitType: 'PUSH' | 'PULL' | 'LEGS';
  arc: ReturnType<typeof useProgramState>['arc'];
  benchmarks: BenchmarkMap;
  initialState?: WorkoutSessionState | null;
  onStateChange?: (state: WorkoutSessionState) => void;
  onSessionComplete?: () => void;
}) {
  const session = useWorkoutSession(day, splitType, arc, benchmarks, initialState);
  const { state } = session;

  useEffect(() => {
    onStateChange?.(state);
  }, [state, onStateChange]);

  const completedCount = state.exercises.filter((ex) => ex.status === 'COMPLETE').length;
  const totalCount = state.exercises.length + (state.hold ? 1 : 0);
  const holdDoneCount = state.hold?.completed ? 1 : 0;
  const progress = totalCount === 0 ? 0 : (completedCount + holdDoneCount) / totalCount;

  const allExercisesComplete = state.exercises.every((ex) => ex.status === 'COMPLETE');
  const holdSatisfied = !state.hold || state.hold.completed;
  const sessionReady = allExercisesComplete && holdSatisfied;

  const [hasFiredComplete, setHasFiredComplete] = useState(false);
  useEffect(() => {
    if (sessionReady && !hasFiredComplete) {
      setHasFiredComplete(true);
      onSessionComplete?.();
    }
  }, [sessionReady, hasFiredComplete, onSessionComplete]);

  return (
    <div style={pageStyle(arc.theme.background)}>
      <SessionHeader
        dayLabel={`Day ${day} of 90 · Arc Day ${arcDayNumber}/30`}
        arcLabel={arc.label}
        splitLabel={`${splitType} Day`}
        weekNumber={weekNumber}
        theme={arc.theme}
      />

      <ProgressBar progress={progress} theme={arc.theme} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
        {state.exercises.map((exercise) => (
          <ExerciseCard
            key={exercise.slug}
            exercise={exercise}
            theme={arc.theme}
            onLogSetReps={(setNumber, reps) => session.logSetReps(exercise.slug, setNumber, reps)}
            onAddBonusSet={() => session.addBonusSet(exercise.slug)}
            onLogDropSetReps={(reps) => session.logDropSetReps(exercise.slug, reps)}
            onFinishExercise={() => session.finishExercise(exercise.slug)}
          />
        ))}

        {state.hold && (
          <HoldCard hold={state.hold} theme={arc.theme} onLogHoldSeconds={session.logHoldSeconds} />
        )}
      </div>

      {sessionReady && (
        <div style={{ ...cardStyle(arc.theme), marginTop: '1rem', textAlign: 'center' }}>
          <p style={{ margin: 0, fontWeight: 700, color: arc.theme.accent, fontSize: '1.1rem' }}>
            Session complete. Beyond Plus Ultra.
          </p>
        </div>
      )}
    </div>
  );
}

function ExerciseCard({
  exercise,
  theme,
  onLogSetReps,
  onAddBonusSet,
  onLogDropSetReps,
  onFinishExercise,
}: {
  exercise: ExerciseSessionState;
  theme: { primary: string; accent: string };
  onLogSetReps: (setNumber: number, reps: number) => void;
  onAddBonusSet: () => void;
  onLogDropSetReps: (reps: number) => void;
  onFinishExercise: () => void;
}) {
  const repsLogged = exercise.sets.reduce((total, set) => total + (set.actualReps ?? 0), 0);
  const allSetsLogged = exercise.sets.every((set) => set.actualReps !== null);
  const isComplete = exercise.status === 'COMPLETE';

  return (
    <div style={{ ...cardStyle(theme), opacity: isComplete ? 0.75 : 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h3 style={{ margin: 0, color: '#f9fafb' }}>{exercise.name}</h3>
        <StatusBadge status={exercise.status} theme={theme} />
      </div>

      <RepPromiseMeter current={repsLogged} goal={exercise.repPromiseGoal} theme={theme} />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
        {exercise.sets.map((set) => (
          <label key={set.setNumber} style={setLabelStyle}>
            <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
              Set {set.setNumber}
              {set.isBonusSet ? ' (bonus)' : ''}
            </span>
            <input
              type="number"
              min={0}
              inputMode="numeric"
              value={set.actualReps ?? ''}
              disabled={isComplete}
              onChange={(e) => onLogSetReps(set.setNumber, Number(e.target.value))}
              style={inputStyle}
            />
          </label>
        ))}
      </div>

      {!exercise.repPromiseMet && allSetsLogged && (
        <button type="button" onClick={onAddBonusSet} style={secondaryButtonStyle(theme)}>
          Promise not kept — add bonus set
        </button>
      )}

      {exercise.status === 'AWAITING_DROP_SET' && exercise.dropSet && (
        <DropSetPanel
          dropSet={exercise.dropSet}
          theme={theme}
          onLogReps={onLogDropSetReps}
          onFinishExercise={onFinishExercise}
        />
      )}

      {exercise.repPromiseMet && !exercise.dropSetEnabled && !isComplete && (
        <button type="button" onClick={onFinishExercise} style={primaryButtonStyle(theme)}>
          Finish Exercise
        </button>
      )}
    </div>
  );
}

function DropSetPanel({
  dropSet,
  theme,
  onLogReps,
  onFinishExercise,
}: {
  dropSet: NonNullable<ExerciseSessionState['dropSet']>;
  theme: { primary: string; accent: string };
  onLogReps: (reps: number) => void;
  onFinishExercise: () => void;
}) {
  return (
    <div style={dropSetPanelStyle(theme)}>
      <p style={{ margin: '0 0 0.5rem', fontWeight: 700, color: theme.accent }}>
        Bodyweight Drop Set unlocked: {dropSet.name}
      </p>
      <p style={{ margin: '0 0 0.5rem', fontSize: '0.85rem', color: '#d1d5db' }}>
        Immediately continue with {dropSet.name.toLowerCase()} — target {dropSet.targetReps} reps to failure.
      </p>
      <label style={setLabelStyle}>
        <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>Reps completed</span>
        <input
          type="number"
          min={0}
          inputMode="numeric"
          value={dropSet.actualReps ?? ''}
          onChange={(e) => onLogReps(Number(e.target.value))}
          style={inputStyle}
        />
      </label>
      <button
        type="button"
        onClick={onFinishExercise}
        disabled={dropSet.actualReps === null}
        style={primaryButtonStyle(theme)}
      >
        Finish Exercise
      </button>
    </div>
  );
}

function HoldCard({
  hold,
  theme,
  onLogHoldSeconds,
}: {
  hold: HoldState;
  theme: { primary: string; accent: string };
  onLogHoldSeconds: (seconds: number) => void;
}) {
  return (
    <div style={{ ...cardStyle(theme), opacity: hold.completed ? 0.75 : 1 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <h3 style={{ margin: 0, color: '#f9fafb' }}>{hold.name}</h3>
        <span style={{ fontSize: '0.8rem', color: theme.accent, fontWeight: 700 }}>
          {hold.completed ? 'HELD' : `Target ${hold.targetSeconds}s`}
        </span>
      </div>
      <label style={setLabelStyle}>
        <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>Seconds held</span>
        <input
          type="number"
          min={0}
          inputMode="numeric"
          value={hold.actualSeconds ?? ''}
          onChange={(e) => onLogHoldSeconds(Number(e.target.value))}
          style={inputStyle}
        />
      </label>
    </div>
  );
}

function RepPromiseMeter({
  current,
  goal,
  theme,
}: {
  current: number;
  goal: number;
  theme: { primary: string; accent: string };
}) {
  const pct = Math.min(100, Math.round((current / goal) * 100));
  return (
    <div style={{ marginTop: '0.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#9ca3af' }}>
        <span>Rep Promise</span>
        <span>
          {current} / {goal}
        </span>
      </div>
      <div style={{ height: 8, borderRadius: 4, background: '#1f2937', overflow: 'hidden', marginTop: 4 }}>
        <div
          style={{
            height: '100%',
            width: `${pct}%`,
            background: pct >= 100 ? theme.accent : theme.primary,
            transition: 'width 200ms ease',
          }}
        />
      </div>
    </div>
  );
}

function StatusBadge({
  status,
  theme,
}: {
  status: ExerciseSessionState['status'];
  theme: { primary: string; accent: string };
}) {
  const labels: Record<ExerciseSessionState['status'], string> = {
    LOCKED_IN_PROGRESS: 'In Progress',
    AWAITING_DROP_SET: 'Drop Set',
    COMPLETE: 'Complete',
  };
  return (
    <span
      style={{
        fontSize: '0.7rem',
        fontWeight: 700,
        letterSpacing: '0.05em',
        textTransform: 'uppercase',
        color: status === 'COMPLETE' ? theme.accent : '#9ca3af',
      }}
    >
      {labels[status]}
    </span>
  );
}

function SessionHeader({
  dayLabel,
  arcLabel,
  splitLabel,
  weekNumber,
  theme,
}: {
  dayLabel: string;
  arcLabel: string;
  splitLabel: string;
  weekNumber: number;
  theme: { primary: string; accent: string };
}) {
  return (
    <header style={{ marginBottom: '1rem' }}>
      <p style={{ margin: 0, fontSize: '0.8rem', color: theme.accent, fontWeight: 700, letterSpacing: '0.05em' }}>
        {arcLabel.toUpperCase()} · WEEK {weekNumber}
      </p>
      <h2 style={{ margin: '0.25rem 0 0', color: '#f9fafb', fontSize: '1.4rem' }}>{splitLabel}</h2>
      <p style={{ margin: '0.15rem 0 0', color: '#9ca3af', fontSize: '0.85rem' }}>{dayLabel}</p>
    </header>
  );
}

function ProgressBar({ progress, theme }: { progress: number; theme: { primary: string; accent: string } }) {
  return (
    <div style={{ height: 6, borderRadius: 3, background: '#1f2937', overflow: 'hidden' }}>
      <div
        style={{
          height: '100%',
          width: `${Math.round(progress * 100)}%`,
          background: theme.accent,
          transition: 'width 200ms ease',
        }}
      />
    </div>
  );
}

function pageStyle(background: string): React.CSSProperties {
  return {
    background,
    minHeight: '100vh',
    padding: '1.5rem',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  };
}

function cardStyle(theme: { primary: string }): React.CSSProperties {
  return {
    background: '#111827',
    border: `1px solid ${theme.primary}33`,
    borderRadius: 12,
    padding: '1rem 1.25rem',
  };
}

function dropSetPanelStyle(theme: { primary: string; accent: string }): React.CSSProperties {
  return {
    marginTop: '0.75rem',
    padding: '0.75rem',
    borderRadius: 8,
    background: `${theme.accent}14`,
    border: `1px dashed ${theme.accent}66`,
  };
}

const setLabelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
};

const inputStyle: React.CSSProperties = {
  width: 64,
  padding: '0.35rem 0.5rem',
  borderRadius: 6,
  border: '1px solid #374151',
  background: '#0b1220',
  color: '#f9fafb',
};

function primaryButtonStyle(theme: { primary: string; accent: string }): React.CSSProperties {
  return {
    marginTop: '0.75rem',
    padding: '0.6rem 1rem',
    borderRadius: 8,
    border: 'none',
    background: theme.accent,
    color: '#111827',
    fontWeight: 700,
    cursor: 'pointer',
    width: '100%',
  };
}

function secondaryButtonStyle(theme: { primary: string; accent: string }): React.CSSProperties {
  return {
    marginTop: '0.5rem',
    padding: '0.5rem 1rem',
    borderRadius: 8,
    border: `1px solid ${theme.accent}`,
    background: 'transparent',
    color: theme.accent,
    fontWeight: 600,
    cursor: 'pointer',
    width: '100%',
  };
}

export default WorkoutSessionTracker;
