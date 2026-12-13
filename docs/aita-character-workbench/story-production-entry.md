# aita 正式剧情与工作台入口

更新于 2026-12-11。`story.aita.life` 和 `studio.aita.life` 绑定同一个 SillyTavern Serverless Edition Worker。独立的 aita 账号 Worker 负责账户、会话与账务。 [aita 服务架构与数据归属图](https://github.com/macsunOnes/aita/blob/codex/story-multi-character/docs/aita-service-architecture.md)

| 入口 | 鉴权与用途 |
| --- | --- |
| `https://story.aita.life` | Cloudflare Access 保护 ST 共享制作实例。ST 的原生角色、独立世界书、设置及聊天由此实例管理 |
| `https://studio.aita.life` | aita Google 管理员登录。角色草稿、试玩、试听和发布使用 `/api/aita-content/*`，独立世界书使用此 Worker 的 `/api/worldinfo/*` |
| `https://story.aita.life/v1/story/*` | App 与模拟器使用 aita 用户会话。Worker 从会话取得稳定账号 ID，读取共享角色发布目录，并按账号归属读写故事、回合及进度 |

## 正式数据绑定

| Worker 绑定 | 数据与职责 |
| --- | --- |
| `DB`、`BUCKET` | ST 共享制作实例的 D1 和 R2。独立世界书由 Studio 和 ST 网页共用 |
| `AITA_CONTENT`、`AITA_CONTENT_MEDIA` | aita 角色草稿、发布版本、现行目录和封面。Studio 负责编辑和发布，App 读取已发布版本。独立世界书进入 App 剧情前，需保存并重新发布关联角色 |
| `AITA_STORY_DATA` | aita App 的私有剧情。所有账号共用 D1，故事的归属按服务端校验出的账号 ID 区分 |
| `AITA_ACCOUNTS` | 正式账号服务所管理的 D1。账号服务负责会话签发、用户资料、消费和账本。剧情 Worker 使用该绑定校验会话及身份 |
| `AITA_ACCOUNT_SERVICE` | Studio Google 回跳通过该服务绑定兑换 aita 会话。服务端随后核验管理员权限 |

正式绑定沿用现有 Cloudflare 资源，实际环境以 [生产发布配置](../../wrangler.aita-story-production.jsonc) 为准。手机先显示按账号分区的 SQLite 快照，再通过正式剧情 API 按版本和游标同步。本机语音可从缓存重播。 [TavernForge 工作台](tavernforge.md)

## 发布验收

1. 构建静态资源，核对同一个 Worker 绑定两个正式域名和上述存储。业务流量继续使用现有账号库及剧情库。
2. 验证 ST 网页的 Access、Studio 的 aita 管理员登录和 App 的普通账号登录。普通账号访问管理 API 应返回 403。
3. 用两个隔离账号核对共享目录及私人剧情归属。一个账号无法恢复另一账号的故事。App 端核对 SQLite 本地先读、云端增量和已有语音回放。
4. 在 Studio 试玩并发布验证过的角色版本，从 App API 回读发布版本。故障回滚使用正式 Worker 的上一可用版本。

旧 QA 公网入口已退役。设备和构建验收见 [正式剧情发布记录](https://github.com/macsunOnes/aita/blob/main/docs/aita-story-production-release.md)。
