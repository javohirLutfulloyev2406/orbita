CREATE TABLE tasks (
    id                  UUID PRIMARY KEY,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title               VARCHAR(500) NOT NULL,
    description         TEXT NOT NULL DEFAULT '',
    category            VARCHAR(20) NOT NULL
                        CHECK (category IN ('work','study','personal','health','finance','family','development','social','interests','other')),
    priority            VARCHAR(10) NOT NULL CHECK (priority IN ('HIGH','MEDIUM','LOW')),
    status              VARCHAR(20) NOT NULL
                        CHECK (status IN ('PENDING','IN_PROGRESS','COMPLETED','CANCELLED','DEFERRED','ARCHIVED')),
    due_date            DATE,
    estimated_duration  INTEGER,
    time_block          VARCHAR(10) NOT NULL CHECK (time_block IN ('MORNING','AFTERNOON','EVENING','ANYTIME')),
    is_main_focus       BOOLEAN NOT NULL DEFAULT FALSE,
    goal_id             UUID REFERENCES goals(id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED,
    week_start          DATE,
    completed_at        TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL,
    updated_at          TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_goal_id ON tasks(goal_id);
CREATE INDEX idx_tasks_week_start ON tasks(user_id, week_start);

CREATE TABLE plan_items (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_id     UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
    date        DATE NOT NULL,
    start_time  VARCHAR(5),
    end_time    VARCHAR(5),
    position   BIGINT NOT NULL,
    is_main_focus BOOLEAN NOT NULL DEFAULT FALSE,
    state       VARCHAR(10) NOT NULL CHECK (state IN ('ACTIVE','MOVED')),
    moved_to    DATE,
    moved_from  DATE,
    created_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_plan_items_user_id ON plan_items(user_id);
CREATE INDEX idx_plan_items_task_id ON plan_items(task_id);
CREATE INDEX idx_plan_items_user_date ON plan_items(user_id, date);
