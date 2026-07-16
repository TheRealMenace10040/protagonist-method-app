import React, { useState } from 'react';
import { PRIMARY_EXERCISES } from '../data/exercises';
import type { UserProfile } from '../lib/localStore';

export interface OnboardingProps {
  onComplete: (profile: UserProfile) => void;
}

function todayISODate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function Onboarding({ onComplete }: OnboardingProps) {
  const [displayName, setDisplayName] = useState('');
  const [programStartDate, setProgramStartDate] = useState(todayISODate());
  const [benchmarks, setBenchmarks] = useState<Record<string, string>>({});

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedBenchmarks: Record<string, number> = {};
    for (const exercise of PRIMARY_EXERCISES) {
      const raw = benchmarks[exercise.slug];
      const parsed = Number(raw);
      parsedBenchmarks[exercise.slug] = Number.isFinite(parsed) && parsed > 0 ? parsed : 8;
    }
    onComplete({
      displayName: displayName.trim() || 'Protagonist',
      programStartDate,
      benchmarks: parsedBenchmarks,
    });
  }

  return (
    <div style={pageStyle}>
      <form onSubmit={handleSubmit} style={cardStyle}>
        <h1 style={{ margin: '0 0 0.25rem', color: '#f9fafb', fontSize: '1.5rem' }}>Episode 1</h1>
        <p style={{ margin: '0 0 1.5rem', color: '#9ca3af', fontSize: '0.9rem' }}>
          Record your baseline. Every Rep Promise for the next 90 days is calculated from these numbers.
        </p>

        <label style={fieldStyle}>
          <span style={labelTextStyle}>Name</span>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="What do we call you?"
            style={inputStyle}
          />
        </label>

        <label style={fieldStyle}>
          <span style={labelTextStyle}>Program start date</span>
          <input
            type="date"
            value={programStartDate}
            onChange={(e) => setProgramStartDate(e.target.value)}
            style={inputStyle}
            required
          />
        </label>

        <h2 style={{ margin: '1.5rem 0 0.5rem', color: '#f9fafb', fontSize: '1.05rem' }}>
          Max reps (to failure, good form)
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          {PRIMARY_EXERCISES.map((exercise) => (
            <label key={exercise.slug} style={fieldStyle}>
              <span style={labelTextStyle}>{exercise.name}</span>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={benchmarks[exercise.slug] ?? ''}
                onChange={(e) =>
                  setBenchmarks((prev) => ({ ...prev, [exercise.slug]: e.target.value }))
                }
                placeholder="0"
                style={inputStyle}
              />
            </label>
          ))}
        </div>

        <button type="submit" style={submitButtonStyle}>
          Begin the Program
        </button>
      </form>
    </div>
  );
}

const pageStyle: React.CSSProperties = {
  minHeight: '100vh',
  background: '#0b1220',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '1.5rem',
  fontFamily: 'system-ui, -apple-system, sans-serif',
};

const cardStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: 480,
  background: '#111827',
  border: '1px solid #1f2937',
  borderRadius: 12,
  padding: '1.5rem',
};

const fieldStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  marginBottom: '0.75rem',
};

const labelTextStyle: React.CSSProperties = {
  fontSize: '0.8rem',
  color: '#9ca3af',
};

const inputStyle: React.CSSProperties = {
  padding: '0.5rem 0.6rem',
  borderRadius: 6,
  border: '1px solid #374151',
  background: '#0b1220',
  color: '#f9fafb',
  fontSize: '0.95rem',
};

const submitButtonStyle: React.CSSProperties = {
  marginTop: '1.5rem',
  width: '100%',
  padding: '0.75rem',
  borderRadius: 8,
  border: 'none',
  background: '#60a5fa',
  color: '#111827',
  fontWeight: 700,
  fontSize: '1rem',
  cursor: 'pointer',
};
