import React, { useState } from 'react';
import { WorkoutSessionTracker } from './components/WorkoutSessionTracker';
import { Onboarding } from './components/Onboarding';
import { ProgressOverview } from './components/ProgressOverview';
import { dayNumberFromStartDate } from './lib/programState';
import {
  clearProfile,
  loadCompletedDays,
  loadProfile,
  loadSessionState,
  markDayComplete,
  saveProfile,
  saveSessionState,
  type UserProfile,
} from './lib/localStore';

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(() => loadProfile());
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    const existing = loadProfile();
    return existing ? dayNumberFromStartDate(existing.programStartDate) : 1;
  });
  const [completedDays, setCompletedDays] = useState<number[]>(() => loadCompletedDays());

  if (!profile) {
    return (
      <Onboarding
        onComplete={(newProfile) => {
          saveProfile(newProfile);
          setProfile(newProfile);
          setSelectedDay(dayNumberFromStartDate(newProfile.programStartDate));
        }}
      />
    );
  }

  const todayDay = dayNumberFromStartDate(profile.programStartDate);

  function goToDay(day: number) {
    setSelectedDay(Math.min(90, Math.max(1, day)));
  }

  function handleResetProfile() {
    if (!window.confirm('Reset your program? This clears your local progress and benchmarks.')) return;
    clearProfile();
    setProfile(null);
  }

  return (
    <div style={shellStyle}>
      <div style={toolbarStyle}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem' }}>
          <h1 style={{ margin: 0, fontSize: '1.1rem', color: '#f9fafb' }}>Protagonist Method</h1>
          <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>{profile.displayName}</span>
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <button style={navButtonStyle} onClick={() => goToDay(selectedDay - 1)} disabled={selectedDay <= 1}>
            ← Prev
          </button>
          <input
            type="number"
            min={1}
            max={90}
            value={selectedDay}
            onChange={(e) => goToDay(Number(e.target.value))}
            style={dayInputStyle}
          />
          <button style={navButtonStyle} onClick={() => goToDay(selectedDay + 1)} disabled={selectedDay >= 90}>
            Next →
          </button>
          <button style={navButtonStyle} onClick={() => goToDay(todayDay)} disabled={selectedDay === todayDay}>
            Today
          </button>
          <button style={resetButtonStyle} onClick={handleResetProfile}>
            Reset
          </button>
        </div>
      </div>

      <div style={{ padding: '0 1.5rem' }}>
        <ProgressOverview selectedDay={selectedDay} completedDays={completedDays} onSelectDay={goToDay} />
      </div>

      <WorkoutSessionTracker
        key={selectedDay}
        day={selectedDay}
        benchmarks={profile.benchmarks}
        initialState={loadSessionState(selectedDay)}
        onStateChange={(state) => saveSessionState(selectedDay, state)}
        onSessionComplete={() => {
          markDayComplete(selectedDay);
          setCompletedDays(loadCompletedDays());
        }}
      />
    </div>
  );
}

const shellStyle: React.CSSProperties = {
  minHeight: '100vh',
  background: '#0b1220',
  fontFamily: 'system-ui, -apple-system, sans-serif',
};

const toolbarStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '0.75rem',
  padding: '1rem 1.5rem',
  borderBottom: '1px solid #1f2937',
};

const navButtonStyle: React.CSSProperties = {
  padding: '0.4rem 0.7rem',
  borderRadius: 6,
  border: '1px solid #374151',
  background: '#111827',
  color: '#e5e7eb',
  fontSize: '0.8rem',
  cursor: 'pointer',
};

const resetButtonStyle: React.CSSProperties = {
  ...navButtonStyle,
  border: '1px solid #7f1d1d',
  color: '#f87171',
};

const dayInputStyle: React.CSSProperties = {
  width: 56,
  padding: '0.4rem 0.5rem',
  borderRadius: 6,
  border: '1px solid #374151',
  background: '#0b1220',
  color: '#f9fafb',
  textAlign: 'center',
};
