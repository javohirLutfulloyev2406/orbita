CREATE TABLE activities (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title       VARCHAR(500) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category    VARCHAR(20) NOT NULL
                CHECK (category IN ('work','study','personal','health','finance','family','development','social','interests','other')),
    date        DATE NOT NULL,
    duration    INTEGER,
    created_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_activities_user_id ON activities(user_id);
CREATE INDEX idx_activities_user_date ON activities(user_id, date);
