CREATE TABLE IF NOT EXISTS aita_story_voice (
    session_id TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    segment INTEGER NOT NULL,
    audio_id TEXT NOT NULL,
    blocks_json TEXT NOT NULL,
    PRIMARY KEY (session_id, sequence, segment),
    FOREIGN KEY (session_id, sequence)
        REFERENCES liveavatar_story_transcript(session_id, sequence) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS aita_story_voice_audio
    ON aita_story_voice(audio_id);

CREATE INDEX IF NOT EXISTS aita_story_voice_forks
    ON liveavatar_story_turns(main_chat, owner, fork_sequence);
