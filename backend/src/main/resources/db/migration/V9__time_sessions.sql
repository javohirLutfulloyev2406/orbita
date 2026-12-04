CREATE TABLE time_sessions (
    id                  UUID PRIMARY KEY,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_id             UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    started_at          TIMESTAMPTZ NOT NULL,
    ended_at            TIMESTAMPTZ,
    paused_at           TIMESTAMPTZ,
    accumulated_seconds BIGINT NOT NULL DEFAULT 0,
    status              VARCHAR(20) NOT NULL CHECK (status IN ('RUNNING','PAUSED','COMPLETED')),
    created_at          TIMESTAMPTZ NOT NULL,
    updated_at          TIMESTAMPTZ NOT NULL
);

CREATE UNIQUE INDEX uq_time_sessions_one_active_per_user
    ON time_sessions(user_id)
    WHERE status IN ('RUNNING','PAUSED');

CREATE INDEX idx_time_sessions_user_status ON time_sessions(user_id, status);
CREATE INDEX idx_time_sessions_task ON time_sessions(task_id);
CREATE INDEX idx_time_sessions_started_at ON time_sessions(user_id, started_at);
