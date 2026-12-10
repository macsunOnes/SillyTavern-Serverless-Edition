CREATE TABLE aita_character_drafts (
    character_id TEXT PRIMARY KEY,
    revision INTEGER NOT NULL,
    content_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
);
CREATE TABLE aita_character_releases (
    character_id TEXT NOT NULL,
    release_id TEXT NOT NULL,
    draft_revision INTEGER NOT NULL,
    content_json TEXT NOT NULL,
    published_by TEXT NOT NULL,
    published_at INTEGER NOT NULL,
    PRIMARY KEY (character_id, release_id)
);
CREATE TABLE aita_character_directory (
    character_id TEXT PRIMARY KEY,
    release_id TEXT NOT NULL,
    FOREIGN KEY (character_id, release_id) REFERENCES aita_character_releases(character_id, release_id)
);
