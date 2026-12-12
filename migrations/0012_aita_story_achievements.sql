CREATE TABLE aita_story_achievements (
    owner TEXT NOT NULL,
    character_id TEXT NOT NULL,
    achievement_id TEXT NOT NULL,
    release_id TEXT NOT NULL,
    definition_json TEXT NOT NULL,
    awarded_at INTEGER NOT NULL,
    claimed_at INTEGER,
    PRIMARY KEY (owner, character_id, achievement_id)
);
