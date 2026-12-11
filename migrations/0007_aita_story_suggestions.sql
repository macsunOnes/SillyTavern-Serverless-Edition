CREATE TABLE IF NOT EXISTS aita_story_suggestions (
    session_id TEXT PRIMARY KEY NOT NULL REFERENCES liveavatar_story_turns(id) ON DELETE CASCADE,
    revision TEXT NOT NULL,
    player_name TEXT NOT NULL DEFAULT '',
    suggestions_json TEXT NOT NULL
);
