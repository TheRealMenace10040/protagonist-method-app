# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```
npm run dev       # start Vite dev server (http://localhost:5173)
npm run build      # tsc --noEmit (strict typecheck) then vite build
npm run preview    # serve the production build locally
```

There is no test suite or linter configured in this project — do not invoke `npm test` or `npm run lint`. Typechecking is the only automated gate, and it's part of `npm run build`; run `./node_modules/.bin/tsc --noEmit` directly for a faster standalone check.

## Architecture

This is a **local-first React SPA with no backend**. Everything — profile, benchmarks, per-day workout progress — is persisted to `localStorage` via [src/lib/localStore.ts](src/lib/localStore.ts). `db/schema.sql` and [src/types/database.ts](src/types/database.ts) describe an intended relational schema (Postgres) for a future sync layer, but **nothing in the app currently reads or writes a real database** — treat them as a design blueprint, not live code paths.

### Domain model: the 90-day program

[src/lib/programState.ts](src/lib/programState.ts) is the single source of truth for turning a day number (1-90) into everything the UI needs:

- **Arcs**: three 30-day blocks (Awakening → Powerup → Final Form), each with its own theme colors, a `repPromiseMultiplier`, and flags for whether Drop Sets / Holds are active that Arc. Defined in the `ARCS` map — this is where Arc-level tuning lives, not scattered through components.
- **Split rotation**: Push/Pull/Legs/Rest is a deterministic 4-day cycle derived from `(day - 1) % 4` — there is no stored schedule table, so any exercise list is always computed fresh from the day number.
- `dayNumberFromStartDate` converts a profile's `programStartDate` into "day N". It deliberately compares calendar dates via `Date.UTC(y, m, d)` rather than diffing raw `Date` instants — mixing UTC-parsed date strings with local wall-clock time previously caused an off-by-one near midnight in timezones ahead of/behind UTC. Keep that pattern if you touch this function.

### Exercise data

[src/data/exercises.ts](src/data/exercises.ts) seeds three catalogs: `PRIMARY_EXERCISES` (each with a per-Arc set count and a paired `dropSetSlug`), `DROP_SET_EXERCISES` (the easier bodyweight variants), and `HOLD_EXERCISES` (Final-Form-only isometric holds, one per split type). Adding a new exercise means adding it here, not in a component.

### The gamification state machine

[src/hooks/useWorkoutSession.ts](src/hooks/useWorkoutSession.ts) is a `useReducer` that drives the "Beyond Plus Ultra" loop for a single day:

1. **Rep Promise**: goal = `ceil(episode1Benchmark × arc.repPromiseMultiplier)`. An exercise can't reach `COMPLETE` until logged reps across all sets meet the goal; if the user falls short after their programmed sets, `ADD_BONUS_SET` appends another set rather than failing the exercise out.
2. **Bodyweight Drop Set**: once the Rep Promise is met, if `arc.dropSetsEnabled` (Powerup and Final Form), the exercise moves to `AWAITING_DROP_SET` and surfaces the paired easier exercise — it can't reach `COMPLETE` until that's logged too.
3. **Holds**: tracked independently of the primary exercises (`WorkoutSessionState.hold`), not per-exercise — only Final Form days have one.

`buildInitialSessionState` is what constructs a fresh session from Arc + benchmarks; `useWorkoutSession` accepts an optional `persistedState` used only on mount (lazy `useReducer` init) to rehydrate a saved session — **not** on every render.

### Component / persistence wiring

[src/components/WorkoutSessionTracker.tsx](src/components/WorkoutSessionTracker.tsx) is the self-contained tracker UI — plain inline styles (`React.CSSProperties`), no CSS framework or component library. `ExerciseCard`, `DropSetPanel`, `HoldCard`, `RepPromiseMeter`, etc. are local, non-exported subcomponents in the same file rather than split out.

Because `useWorkoutSession`'s initializer only runs once per mount, [src/App.tsx](src/App.tsx) forces a full remount on day change by rendering `<WorkoutSessionTracker key={selectedDay} .../>` — if you refactor day navigation, preserve this `key` or session state will leak across days. `onStateChange` fires on every state change and is wired straight to `saveSessionState(day, state)`; `onSessionComplete` fires once when every exercise (and the hold, if any) is done, wired to `markDayComplete(day)`.

### Dev server outside this repo

`npm run dev` is also registered as a named launch config at `C:\Users\denni\.claude\launch.json` (`protagonist-method-app`, port 5173) for browser-preview tooling — that file lives outside this project directory, in the parent home folder.
