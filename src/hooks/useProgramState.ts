import { useMemo } from 'react';
import { deriveProgramState, dayNumberFromStartDate, type ProgramDayState } from '../lib/programState';

/**
 * Derives the full theming/split/nutrition state for a given program day.
 * Pass an explicit `day` (1-90) when the user is browsing history; omit it
 * (and pass `programStartDate` instead) to resolve "today" automatically.
 */
export function useProgramState(
  day: number | null,
  programStartDate?: string
): ProgramDayState {
  return useMemo(() => {
    const resolvedDay = day ?? (programStartDate ? dayNumberFromStartDate(programStartDate) : 1);
    return deriveProgramState(resolvedDay);
  }, [day, programStartDate]);
}
