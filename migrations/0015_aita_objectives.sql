CREATE TABLE IF NOT EXISTS aita_objective_drafts (
    work TEXT PRIMARY KEY,
    revision INTEGER NOT NULL,
    plans TEXT NOT NULL,
    published_revision INTEGER NOT NULL DEFAULT 0,
    updated_by TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    publication TEXT
);
CREATE TABLE IF NOT EXISTS aita_objective_releases (
    id TEXT PRIMARY KEY,
    work TEXT NOT NULL,
    revision INTEGER NOT NULL,
    character_id TEXT NOT NULL,
    release_id TEXT NOT NULL,
    opening_id TEXT NOT NULL,
    plan TEXT NOT NULL,
    published_by TEXT NOT NULL,
    published_at INTEGER NOT NULL,
    active INTEGER NOT NULL CHECK(active IN (0,1)),
    audience TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS aita_one_active_objective
    ON aita_objective_releases(character_id, release_id, opening_id, audience) WHERE active=1;
CREATE INDEX IF NOT EXISTS aita_objective_by_work ON aita_objective_releases(work, active);
