-- Apply only to AITA_CONTENT. The operations platform controls these grants.
-- No row means a regular user. Management never implies creator access.
CREATE TABLE IF NOT EXISTS studio_permissions (
 account_id TEXT PRIMARY KEY,
 user_type TEXT NOT NULL DEFAULT 'user' CHECK(user_type IN ('user','creator','management')),
 studio_login INTEGER NOT NULL DEFAULT 0 CHECK(studio_login IN (0,1)),
 skill_upload INTEGER NOT NULL DEFAULT 0 CHECK(skill_upload IN (0,1)),
 skill_update INTEGER NOT NULL DEFAULT 0 CHECK(skill_update IN (0,1)),
 legacy_owner INTEGER NOT NULL DEFAULT 0 CHECK(legacy_owner IN (0,1)),
 display_email TEXT,
 updated_by TEXT NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS studio_single_legacy_owner ON studio_permissions(legacy_owner) WHERE legacy_owner=1;
CREATE TABLE IF NOT EXISTS studio_skill_keys (
    digest TEXT PRIMARY KEY,
    account_id TEXT NOT NULL REFERENCES studio_permissions(account_id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
);
