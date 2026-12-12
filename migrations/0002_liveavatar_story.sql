CREATE TABLE IF NOT EXISTS liveavatar_story_turns (
    id TEXT PRIMARY KEY NOT NULL,
    owner TEXT NOT NULL,
    history_json TEXT NOT NULL,
    options_json TEXT NOT NULL,
    shown_json TEXT NOT NULL,
    lease TEXT,
    lease_until INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS liveavatar_story_expires ON liveavatar_story_turns(expires_at);
