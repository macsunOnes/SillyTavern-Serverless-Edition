-- Operator-managed association inside one trusted ST instance. Never match by display name.
CREATE TABLE IF NOT EXISTS aita_story_st_chat (
    session_id TEXT PRIMARY KEY REFERENCES liveavatar_story_turns(id) ON DELETE CASCADE,
    owner TEXT NOT NULL,
    chat_id TEXT NOT NULL UNIQUE REFERENCES chat_index(id) ON DELETE CASCADE
);
