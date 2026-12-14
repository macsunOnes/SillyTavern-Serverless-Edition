CREATE TABLE IF NOT EXISTS aita_work_pages (
    id TEXT PRIMARY KEY,
    work TEXT NOT NULL UNIQUE,
    draft TEXT NOT NULL,
    revision INTEGER NOT NULL,
    published TEXT,
    published_revision INTEGER NOT NULL DEFAULT 0
);
