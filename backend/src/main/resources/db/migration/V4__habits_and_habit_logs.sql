CREATE TABLE habits (
    id              UUID PRIMARY KEY,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(500) NOT NULL,
    description     TEXT NOT NULL DEFAULT '',
    category        VARCHAR(20) NOT NULL
                    CHECK (category IN ('work','study','personal','health','finance','family','development','social','interests','other')),
    frequency       VARCHAR(10) NOT NULL CHECK (frequency IN ('DAILY','WEEKLY')),
    target_per_week INTEGER NOT NULL CHECK (target_per_week BETWEEN 1 AND 7),
    icon            VARCHAR(16) NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_habits_user_id ON habits(user_id);

CREATE TABLE habit_logs (
    id            UUID PRIMARY KEY,
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    habit_id      UUID NOT NULL REFERENCES habits(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
    date          DATE NOT NULL,
    completed     BOOLEAN NOT NULL DEFAULT TRUE,
    completed_at  TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL,
    UNIQUE (habit_id, date)
);
CREATE INDEX idx_habit_logs_user_id ON habit_logs(user_id);
CREATE INDEX idx_habit_logs_habit_id ON habit_logs(habit_id);
