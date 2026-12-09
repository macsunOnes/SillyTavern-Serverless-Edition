CREATE TABLE liveavatar_story_releases (
    character_id TEXT NOT NULL,
    release_id TEXT NOT NULL,
    card_file TEXT NOT NULL,
    subtitle TEXT NOT NULL DEFAULT '',
    config_json TEXT NOT NULL CHECK (json_valid(config_json)),
    published INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0, 1)),
    PRIMARY KEY (character_id, release_id)
);

CREATE UNIQUE INDEX liveavatar_story_active_release
ON liveavatar_story_releases(character_id) WHERE published = 1;

INSERT INTO liveavatar_story_releases (character_id, release_id, card_file, subtitle, config_json, published)
VALUES
    ('suqingyi', 'suqingyi-v1', '苏清漪.png', '太玄宗 · 外门大师姐', '{"scenePolicy":"required","optionLength":64}', 1),
    ('suwantang', 'suwantang-v1', '苏晚棠.png', '晏宫 · 宫廷故事', '{"scenePolicy":"inherit","optionLength":14}', 1);
