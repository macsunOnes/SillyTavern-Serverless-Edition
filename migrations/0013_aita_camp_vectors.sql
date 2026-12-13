-- Apply to story D1 only. No FK: deletion jobs must outlive their source rows.
CREATE TABLE aita_camp_vector_jobs (
    session_id TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    owner TEXT NOT NULL,
    audience TEXT NOT NULL CHECK (audience IN ('private','public')),
    indexed INTEGER NOT NULL DEFAULT 0,
    due INTEGER NOT NULL DEFAULT 0,
    lease TEXT,
    PRIMARY KEY(session_id,sequence)
);
CREATE INDEX aita_camp_due ON aita_camp_vector_jobs(due);
CREATE TRIGGER aita_camp_enqueue AFTER INSERT ON liveavatar_story_transcript
WHEN NEW.sequence > 0 AND json_extract(NEW.turn_json,'$.camp.audience') IN ('private','public')
BEGIN
    INSERT OR IGNORE INTO aita_camp_vector_jobs(session_id,sequence,owner,audience)
    SELECT NEW.session_id, NEW.sequence, owner, json_extract(NEW.turn_json,'$.camp.audience')
    FROM liveavatar_story_turns WHERE id=NEW.session_id;
END;
CREATE TRIGGER aita_camp_revoke AFTER DELETE ON liveavatar_story_transcript
BEGIN
    UPDATE aita_camp_vector_jobs SET due=0
    WHERE session_id=OLD.session_id AND sequence=OLD.sequence AND lease IS NULL;
END;
CREATE TRIGGER aita_camp_expiry AFTER UPDATE OF expires_at ON liveavatar_story_turns
WHEN NEW.expires_at>0
BEGIN
    UPDATE aita_camp_vector_jobs SET due=MIN(due,NEW.expires_at)
    WHERE session_id=NEW.id AND lease IS NULL;
END;
INSERT OR IGNORE INTO aita_camp_vector_jobs(session_id,sequence,owner,audience)
SELECT t.session_id,t.sequence,s.owner,json_extract(t.turn_json,'$.camp.audience')
FROM liveavatar_story_transcript t JOIN liveavatar_story_turns s ON s.id=t.session_id
WHERE t.sequence>0 AND json_extract(t.turn_json,'$.camp.audience') IN ('private','public');
