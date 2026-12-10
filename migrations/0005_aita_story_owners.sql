CREATE TABLE aita_story_owners (
    account_id TEXT PRIMARY KEY NOT NULL,
    legacy_owner TEXT UNIQUE NOT NULL
);
