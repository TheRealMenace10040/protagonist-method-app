import React from 'react';
import { arcForDay } from '../lib/programState';

export interface ProgressOverviewProps {
  selectedDay: number;
  completedDays: number[];
  onSelectDay: (day: number) => void;
}

export function ProgressOverview({ selectedDay, completedDays, onSelectDay }: ProgressOverviewProps) {
  const completedSet = new Set(completedDays);
  const days = Array.from({ length: 90 }, (_, i) => i + 1);

  return (
    <div style={containerStyle}>
      <div style={gridStyle}>
        {days.map((day) => {
          const arc = arcForDay(day);
          const isSelected = day === selectedDay;
          const isComplete = completedSet.has(day);
          return (
            <button
              key={day}
              type="button"
              onClick={() => onSelectDay(day)}
              title={`Day ${day} — ${arc.label}`}
              style={{
                ...cellStyle,
                background: isComplete ? arc.theme.accent : `${arc.theme.primary}22`,
                border: isSelected ? `2px solid ${arc.theme.accent}` : '1px solid transparent',
                color: isComplete ? '#111827' : '#9ca3af',
              }}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  overflowX: 'auto',
  paddingBottom: '0.5rem',
};

const gridStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(30, minmax(24px, 1fr))',
  gap: 4,
  minWidth: 620,
};

const cellStyle: React.CSSProperties = {
  aspectRatio: '1',
  borderRadius: 4,
  fontSize: '0.65rem',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
};
