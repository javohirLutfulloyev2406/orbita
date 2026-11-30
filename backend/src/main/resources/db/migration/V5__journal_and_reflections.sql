CREATE TABLE journal_entries (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title       VARCHAR(500) NOT NULL,
    content     TEXT NOT NULL DEFAULT '',
    type        VARCHAR(10) NOT NULL CHECK (type IN ('DAILY','MEMORY')),
    date        DATE NOT NULL,
    category    VARCHAR(20) NOT NULL
                CHECK (category IN ('work','study','personal','health','finance','family','development','social','interests','other')),
    image       TEXT,
    created_at  TIMESTAMPTZ NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX idx_journal_entries_user_id ON journal_entries(user_id);

CREATE TABLE journal_entry_tags (
    journal_entry_id UUID NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    tag              VARCHAR(100) NOT NULL,
    PRIMARY KEY (journal_entry_id, tag)
);

CREATE TABLE daily_reflections (
    id                   UUID PRIMARY KEY,
    user_id              UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date                 DATE NOT NULL,
    mood                 VARCHAR(10) NOT NULL CHECK (mood IN ('great','good','okay','low','rough')),
    energy_level         INTEGER NOT NULL CHECK (energy_level BETWEEN 1 AND 5),
    biggest_achievement  TEXT NOT NULL DEFAULT '',
    improvement          TEXT NOT NULL DEFAULT '',
    lesson_learned       TEXT NOT NULL DEFAULT '',
    tomorrow_focus       TEXT NOT NULL DEFAULT '',
    created_at           TIMESTAMPTZ NOT NULL,
    updated_at           TIMESTAMPTZ NOT NULL,
    UNIQUE (user_id, date)
);
CREATE INDEX idx_daily_reflections_user_id ON daily_reflections(user_id);
