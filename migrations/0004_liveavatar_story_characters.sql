ALTER TABLE liveavatar_story_turns ADD COLUMN character_id TEXT NOT NULL DEFAULT 'suqingyi';
ALTER TABLE liveavatar_story_turns ADD COLUMN release_id TEXT NOT NULL DEFAULT 'suqingyi-v1';
ALTER TABLE liveavatar_story_turns ADD COLUMN scene_json TEXT;
ALTER TABLE liveavatar_story_turns ADD COLUMN action_set_id TEXT NOT NULL DEFAULT '';
ALTER TABLE liveavatar_story_transcript ADD COLUMN turn_json TEXT;
CREATE INDEX IF NOT EXISTS liveavatar_story_character_updated
ON liveavatar_story_turns(owner, character_id, updated_at DESC, id);
