ALTER TABLE liveavatar_story_turns ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;
ALTER TABLE liveavatar_story_turns ADD COLUMN title TEXT NOT NULL DEFAULT '';
UPDATE liveavatar_story_turns
SET updated_at = MAX(0, expires_at - 86400000),
    title = COALESCE((
        SELECT substr(json_extract(message.value, '$.content'), 1, 64)
        FROM json_each(liveavatar_story_turns.history_json) AS message
        WHERE json_extract(message.value, '$.role') = 'user'
        ORDER BY CAST(message.key AS INTEGER) LIMIT 1
    ), '');
CREATE INDEX IF NOT EXISTS liveavatar_story_owner_updated
ON liveavatar_story_turns(owner, updated_at DESC, id);

CREATE TABLE liveavatar_story_transcript (
    session_id TEXT NOT NULL REFERENCES liveavatar_story_turns(id),
    sequence INTEGER NOT NULL,
    choice TEXT,
    raw TEXT NOT NULL,
    PRIMARY KEY (session_id, sequence)
);
INSERT INTO liveavatar_story_transcript (session_id, sequence, choice, raw)
SELECT session.id, CAST(message.key AS INTEGER),
       CASE WHEN CAST(message.key AS INTEGER) = 0 THEN NULL
            WHEN json_extract(session.history_json, '$[' || (CAST(message.key AS INTEGER) - 1) || '].role') = 'user'
            THEN json_extract(session.history_json, '$[' || (CAST(message.key AS INTEGER) - 1) || '].content')
            ELSE NULL END,
       json_extract(message.value, '$.content')
FROM liveavatar_story_turns AS session, json_each(session.history_json) AS message
WHERE json_extract(message.value, '$.role') = 'assistant';
