CREATE TABLE aita_studio_draft_stories (
    owner TEXT NOT NULL,
    character_id TEXT NOT NULL,
    id TEXT NOT NULL,
    name TEXT NOT NULL,
    opening_id INTEGER NOT NULL,
    nodes_json TEXT NOT NULL,
    revision INTEGER NOT NULL,
    main_chat TEXT,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (owner, character_id, id)
);
CREATE INDEX aita_studio_draft_stories_recent
    ON aita_studio_draft_stories (owner, character_id, updated_at DESC);
