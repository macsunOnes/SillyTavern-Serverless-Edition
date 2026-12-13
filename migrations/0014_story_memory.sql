-- Story D1 only. The player is implicit in owner. Each segment has its own character observers.
ALTER TABLE liveavatar_story_transcript ADD COLUMN memory_observers TEXT;
CREATE TABLE aita_memory_events (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    session_id TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    segment INTEGER NOT NULL,
    owner TEXT NOT NULL,
    observers TEXT NOT NULL,
    revoked INTEGER NOT NULL DEFAULT 0,
    indexed INTEGER NOT NULL DEFAULT 0,
    due INTEGER NOT NULL DEFAULT 0,
    lease TEXT
);
CREATE UNIQUE INDEX aita_memory_live ON aita_memory_events(session_id,sequence,segment) WHERE revoked=0;
CREATE INDEX aita_memory_due ON aita_memory_events(revoked DESC,due);
CREATE INDEX aita_memory_lease ON aita_memory_events(lease) WHERE lease IS NOT NULL;
CREATE INDEX aita_memory_scopes ON aita_memory_events(session_id,owner,observers,sequence) WHERE revoked=0 AND indexed=1;
CREATE TABLE aita_memory_cursor (id INTEGER PRIMARY KEY, scanned INTEGER NOT NULL, stop INTEGER NOT NULL);
INSERT INTO aita_memory_cursor SELECT 1,0,coalesce(max(rowid),0) FROM liveavatar_story_transcript;
CREATE VIEW aita_memory_sources AS
SELECT t.rowid AS source_row,t.session_id,t.sequence,s.owner,
    b.value AS indexable,
    CASE WHEN b.key='player' THEN -1 ELSE CAST(b.key AS INTEGER) END AS segment,
    CASE
      WHEN t.memory_observers IS NOT NULL THEN json_extract(t.memory_observers,'$.'||b.key)
      WHEN json_extract(t.turn_json,'$.camp.audience')='public' AND s.character_id='suqingyi'
        THEN json_array(s.character_id,'char-1e27b65e-2885-4b6e-b69f-d5ca07a4ee1a')
      WHEN json_extract(t.turn_json,'$.camp.audience')='private' AND s.character_id='suqingyi'
        THEN json_array(s.character_id)
      WHEN json_type(t.turn_json,'$.camp') IS NULL AND json_type(o.turn_json,'$.camp') IS NULL
        THEN json_array(s.character_id)
    END AS observers
FROM liveavatar_story_transcript t
JOIN liveavatar_story_turns s ON s.id=t.session_id
JOIN liveavatar_story_transcript o ON o.session_id=t.session_id AND o.sequence=0
JOIN json_each(json_patch(
    (SELECT json_group_object(CAST(x.key AS TEXT),CASE WHEN json_extract(x.value,'$.speaker')<>'' THEN 1 ELSE 0 END) FROM json_each(t.turn_json,'$.blocks') x
      WHERE json_extract(x.value,'$.text')<>'' AND (json_type(t.turn_json,'$.camp') IS NULL OR json_extract(x.value,'$.speaker')<>'')),
    CASE WHEN length(trim(t.choice))>0 THEN '{"player":1}' ELSE '{}' END
)) b
WHERE t.sequence>0 AND json_type(t.turn_json,'$.blocks')='array' AND s.character_id<>'';
CREATE TRIGGER aita_memory_enqueue AFTER INSERT ON liveavatar_story_transcript WHEN NEW.sequence>0
BEGIN
    INSERT OR IGNORE INTO aita_memory_events(session_id,sequence,segment,owner,observers)
    SELECT session_id,sequence,segment,owner,observers FROM aita_memory_sources
    WHERE source_row=NEW.rowid AND indexable=1 AND json_array_length(observers)>0;
END;
CREATE TRIGGER aita_memory_delete AFTER DELETE ON liveavatar_story_transcript
BEGIN
    UPDATE aita_memory_events SET revoked=1,due=CASE WHEN lease IS NULL THEN 0 ELSE due END
    WHERE session_id=OLD.session_id AND sequence=OLD.sequence AND revoked=0;
END;
CREATE TRIGGER aita_memory_revise AFTER UPDATE OF choice,turn_json,memory_observers ON liveavatar_story_transcript
BEGIN
    UPDATE aita_memory_events SET revoked=1,due=CASE WHEN lease IS NULL THEN 0 ELSE due END
    WHERE session_id=OLD.session_id AND sequence=OLD.sequence AND revoked=0;
    INSERT OR IGNORE INTO aita_memory_events(session_id,sequence,segment,owner,observers)
    SELECT session_id,sequence,segment,owner,observers FROM aita_memory_sources
    WHERE source_row=NEW.rowid AND indexable=1 AND json_array_length(observers)>0;
END;
CREATE TRIGGER aita_memory_expiry AFTER UPDATE OF expires_at,owner ON liveavatar_story_turns
WHEN NEW.expires_at>0 OR NEW.owner<>OLD.owner
BEGIN
    UPDATE aita_memory_events SET due=CASE WHEN NEW.owner<>OLD.owner THEN 0 ELSE min(due,NEW.expires_at) END
    WHERE session_id=OLD.id AND lease IS NULL;
END;
