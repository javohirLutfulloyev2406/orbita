CREATE TABLE goals (
    id              UUID PRIMARY KEY,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title           VARCHAR(500) NOT NULL,
    description     TEXT NOT NULL DEFAULT '',
    category        VARCHAR(20) NOT NULL
                    CHECK (category IN ('work','study','personal','health','finance','family','development','social','interests','other')),
    type            VARCHAR(20) NOT NULL CHECK (type IN ('YEARLY','MONTHLY','WEEKLY')),
    priority        VARCHAR(10) NOT NULL CHECK (priority IN ('HIGH','MEDIUM','LOW')),
    start_date      DATE NOT NULL,
    target_date     DATE NOT NULL,
    progress        INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    status          VARCHAR(20) NOT NULL
                    CHECK (status IN ('NOT_STARTED','IN_PROGRESS','COMPLETED','ON_HOLD','CANCELLED')),
    parent_goal_id  UUID REFERENCES goals(id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED,
    created_at      TIMESTAMPTZ NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_goals_user_id ON goals(user_id);
CREATE INDEX idx_goals_parent_goal_id ON goals(parent_goal_id);

CREATE TABLE goal_milestones (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    goal_id     UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
    title       VARCHAR(500) NOT NULL,
    target_date DATE NOT NULL,
    completed   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_goal_milestones_user_id ON goal_milestones(user_id);
CREATE INDEX idx_goal_milestones_goal_id ON goal_milestones(goal_id);
