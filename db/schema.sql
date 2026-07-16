-- ============================================================================
-- Protagonist Method — Schema
-- Target: PostgreSQL 14+
--
-- SQLite port notes:
--   - Replace `UUID PRIMARY KEY DEFAULT gen_random_uuid()` with
--     `TEXT PRIMARY KEY` and generate UUIDs in the application layer.
--   - Replace `TIMESTAMPTZ` with `TEXT` (ISO-8601) or `INTEGER` (unix epoch).
--   - Replace `NUMERIC(3,2)` with `REAL`.
--   - SQLite has no native BOOLEAN; INTEGER 0/1 works with the same DDL shape.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email               TEXT NOT NULL UNIQUE,
    display_name        TEXT NOT NULL,
    program_start_date  DATE NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Master exercise library. `drop_set_exercise_id` points at the easier
-- bodyweight variant used when a Bodyweight Drop Set is triggered.
CREATE TABLE exercises (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug                    TEXT NOT NULL UNIQUE,
    name                    TEXT NOT NULL,
    split_type              TEXT NOT NULL CHECK (split_type IN ('PUSH', 'PULL', 'LEGS')),
    category                TEXT NOT NULL CHECK (category IN ('PRIMARY', 'DROP_SET', 'HOLD')),
    drop_set_exercise_id    UUID REFERENCES exercises(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Per-Arc tuning for a given exercise: how many sets, whether drop sets /
-- holds are active, and the multiplier applied to the user's Episode 1
-- benchmark to compute that Arc's Rep Promise goal.
CREATE TABLE arc_exercise_config (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    arc                     SMALLINT NOT NULL CHECK (arc IN (1, 2, 3)),
    exercise_id             UUID NOT NULL REFERENCES exercises(id),
    base_sets               SMALLINT NOT NULL CHECK (base_sets > 0),
    rep_promise_multiplier  NUMERIC(3,2) NOT NULL DEFAULT 1.0,
    drop_set_enabled        BOOLEAN NOT NULL DEFAULT FALSE,
    hold_seconds_target     SMALLINT,
    UNIQUE (arc, exercise_id)
);

-- Baseline "Episode 1" benchmark per user/exercise. Rep Promise goals for
-- every Arc are derived from this number, so it is recorded once (on Day 1)
-- and never mutated by later sessions.
CREATE TABLE episode1_benchmarks (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_id         UUID NOT NULL REFERENCES exercises(id),
    max_reps            SMALLINT,
    max_hold_seconds    SMALLINT,
    recorded_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, exercise_id)
);

CREATE TABLE daily_logs (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_number      SMALLINT NOT NULL CHECK (day_number BETWEEN 1 AND 90),
    arc             SMALLINT NOT NULL CHECK (arc IN (1, 2, 3)),
    split_type      TEXT NOT NULL CHECK (split_type IN ('PUSH', 'PULL', 'LEGS', 'REST')),
    status          TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETE')),
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    UNIQUE (user_id, day_number)
);

-- One row per logged set (including bonus sets added to chase a Rep
-- Promise). `rep_promise_goal` is a snapshot of the goal at log time so
-- historical rows stay meaningful if config changes later.
CREATE TABLE exercise_logs (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_log_id            UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
    exercise_id             UUID NOT NULL REFERENCES exercises(id),
    set_number               SMALLINT NOT NULL,
    is_bonus_set             BOOLEAN NOT NULL DEFAULT FALSE,
    target_reps              SMALLINT,
    actual_reps               SMALLINT,
    rep_promise_goal         SMALLINT,
    rep_promise_met          BOOLEAN NOT NULL DEFAULT FALSE,
    hold_seconds_actual      SMALLINT,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tracks the lifecycle of a single "Beyond Plus Ultra" gamified loop
-- (a Rep Promise chase, a Drop Set, or a Hold) so an interrupted session
-- can be resumed exactly where the user left off.
CREATE TABLE beyond_plus_ultra_states (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    daily_log_id    UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
    exercise_id     UUID NOT NULL REFERENCES exercises(id),
    loop_type       TEXT NOT NULL CHECK (loop_type IN ('REP_PROMISE', 'DROP_SET', 'HOLD')),
    status          TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'COMPLETED', 'FAILED')),
    target_value    SMALLINT NOT NULL,
    actual_value    SMALLINT,
    started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at    TIMESTAMPTZ
);

CREATE TABLE nutrition_targets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    arc             SMALLINT NOT NULL CHECK (arc IN (1, 2, 3)),
    daily_calories  INTEGER NOT NULL,
    protein_grams   INTEGER NOT NULL,
    carbs_grams     INTEGER NOT NULL,
    fat_grams       INTEGER NOT NULL,
    UNIQUE (user_id, arc)
);

CREATE INDEX idx_daily_logs_user_day        ON daily_logs (user_id, day_number);
CREATE INDEX idx_exercise_logs_daily_log    ON exercise_logs (daily_log_id);
CREATE INDEX idx_bpu_states_daily_log       ON beyond_plus_ultra_states (daily_log_id);
CREATE INDEX idx_bpu_states_active          ON beyond_plus_ultra_states (user_id, status) WHERE status = 'ACTIVE';
