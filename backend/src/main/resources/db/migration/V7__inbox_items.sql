CREATE TABLE inbox_items (
    id            UUID PRIMARY KEY,
    user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title         VARCHAR(500) NOT NULL,
    description   TEXT NOT NULL DEFAULT '',
    type          VARCHAR(20) NOT NULL CHECK (type IN ('TASK_IDEA','THOUGHT','IDEA','REMINDER','PROJECT')),
    processed     BOOLEAN NOT NULL DEFAULT FALSE,
    processed_as  VARCHAR(10) CHECK (processed_as IN ('TASK','GOAL','JOURNAL','ACTIVITY')),
    created_at    TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_inbox_items_user_id ON inbox_items(user_id);
CREATE INDEX idx_inbox_items_user_processed ON inbox_items(user_id, processed);
