CREATE TABLE IF NOT EXISTS studio_worlds (
    owner TEXT NOT NULL,
    file_id TEXT NOT NULL,
    data TEXT NOT NULL,
    PRIMARY KEY(owner, file_id)
);
