# aita 剧情生产入口

`https://story.aita.life` 由单个剧情 Worker 提供。当前 App 与模拟器构建固定使用此域名。登录 aita 后调用 `/v1/story/*`，使用账号服务签发的会话。工作台走同一个 Worker，管理员可以访问 `/aita/characters` 和管理 API。试玩与用户剧情共用同一角色目录、模型配置和生成代码。

用户剧情路由按账号服务的会话格式验证有效期和注册状态，以稳定账号 ID 作为故事归属。管理员访问仍需 Cloudflare Access 和工作台授权。App 用户路径请求不会使用管理端身份或客户端提供的账号 ID。

## 部署前验收

1. 确认正式 App 登录使用的账号库，把它绑定为 `AITA_ACCOUNTS`。设置 `AITA_STORY_ORIGIN=https://story.aita.life`，并确保部署的静态资源路由将 `/v1/story/*` 和工作台页面交给 Worker。
2. 保留现有剧情存储。核对正式账号能读取自己现有的故事，另一账号无法读取。需要单独确认旧剧情与正式账号的归属时，先完成归属验证。
3. 用正式用户测试登录后进入剧情，覆盖 App 和模拟器。用管理账号保存草稿、试玩并发布测试修订，再从用户 API 回读发布目录。同步检查普通账号无法修改目录。登录域名继续负责签发账号会话，剧情客户端单独配置剧情 API 地址。切换前检查按旧域名和账号分区的 SQLite、封面和语音缓存，确认同一账号可继续读原有内容。
4. 验收后仅调整用户剧情路径的 Cloudflare Access 策略。工作台和其他路径保留原有保护。切换后回归无会话时返回 401、正常会话可用、管理权限仍有效。故障时恢复原路径策略和客户端入口。

2026 年 12 月 11 日已确认沿用手机当前登录的账号库 `liveavatar-accounts-staging` 作为正式账号来源。沿用现有会话签发地址和账号 ID。生产 Worker 只将用户剧情路径交给 aita 会话校验。Build 154 已在 iPhone 15 Pro 使用原 Google 会话直达剧情、恢复旧聊天并触发已缓存语音的播放。模拟器 Google 登录未完成。

## 现有数据绑定

当前 App 联测入口读取账号剧情库 `aita-story-clean-qa`，工作台发布目录及封面在 `aita-character-phase1-qa`。已有 `story.aita.life` Worker 的旧 ST 库没有这些发布目录，原有故事也使用旧身份。可在同一个 Worker 分别配置 `AITA_STORY_DATA`、`AITA_CONTENT` 和 `AITA_CONTENT_MEDIA`，沿用现有库和封面存储。工作台和 App 均从 `AITA_CONTENT` 读取模型配置。核验后再配置正式绑定，现有 ST 数据仍由原有路由使用。

切换只把 `story.aita.life/v1/story/*` 交由 Worker 校验 aita 会话。原工作台、SillyTavern 和其他路径继续使用现有 Access 策略。iOS 候选可通过 `AITA_STORY_API_BASE_URL` 切换剧情地址，保持原账号的本地 SQLite 和语音分区。

生产发布配置为 `wrangler.aita-story-production.jsonc`。部署前用 `npm run build` 生成静态资源。管理员允许名单沿用 Worker 现存的 `AITA_CONTENT_PUBLISHERS` 设置。项目旧故事、账号和实时服务别名已停止使用。

## 旧入口退出

仓库只发布正式剧情 Worker。用于兼容未升级客户端的旧部署按调用情况退役，避免中断仍使用旧包的设备。App 的旧缓存索引继续用于 SQLite 和本机音频，不参与 URL 组装。
