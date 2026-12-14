# 作品信息与同行角色

Studio 在「按作品」下显示作品信息、可用的共享世界书与角色入口。角色的攻略目标仍按角色与开场配置。作品信息独立保存、发布，绝不调用角色或世界书的保存接口。

顶部「预览」控制全局右栏。作品信息使用 H5 作品详情，角色和作品下的世界书使用角色试玩与时间线。打开世界书时优先沿用同作品已选角色，跨作品时选择目标作品的首个角色。切换页面保留右栏宽度和开关状态，调整面板不触发内容保存。

## H5 目录

普通账号沿用 POST `/v1/story/characters`。按 `work_id` 分组，未发布作品信息的老版本保留原兼容逻辑。首次发布新作品时需一次核对全部同行角色，防止遗漏成员继续按旧目录分组。作品 ID 是独立生成的稳定 ID，不能依赖旧客户端临时分组标识。旧故事仍按 session、角色和 release_id 恢复。

| 字段 | 展示规则 |
| --- | --- |
| work_title、work_summary、work_description、work_tags | 标题、一句话简介、分段介绍与标签数组 |
| work_poster_path、work_trailer_path | 独立海报与 WebM 预告片。无视频隐藏播放入口 |
| work_lead | 首位展示角色。角色数取实际发布成员，不推算玩家身份或虚构统计 |
| name、portrait_path、subtitle | 收起时显示已发布角色名、肖像及一句简介 |
| public_bio、banner_path | 展开后完整展示简介与按换行分段的公开长介绍，可选角色横图。按纯文本渲染 |
| openings[].id、title、detail、image_path、preview | 按角色 ID、release_id、开场 ID 定位。无图和无文案分别降级，禁止按地点合并同名开场 |

路径与 portrait_path 一致，前置 /v1 后通过账号网关读取。H5 媒体代理和前端均须允许 /story/work-media/{work_id}/{work_poster 或 work_trailer 或 character_banner}/{sha256}，转发 Range。仅当前已发布且仍有上架成员的作品可读取关联媒体。未发布的对象不得按摘要直读。开场图直接复用当前发布版 image_asset，无需另传。角色换版后旧开场预览隐藏，核对并重填后再发布。只传 player_name，未设 Persona 时省略 player_role，角色图只用于角色。

## 运维与验收

在 AITA_CONTENT 数据库单独应用 0016_aita_work_pages.sql。作品 API 沿用 Studio 权限。GET 和 PUT /api/aita-content/work-info?work=... 读取或按 revision 保存 draft。POST /api/aita-content/work-info/publish?work=... 只发布已保存的 revision。冲突返回 409。新表默认空，更新程序不自动发布任何作品。

联调时分别验证未发布、已发布、换版和角色下架。测试同名地点不同序号，确认无私有正文、提示词、世界书或未勾选角色文案进入目录。Studio 预览不代表 H5 已接入新媒体。若需回滚程序，保留独立表和 R2 对象。

## Studio 的 H5 预览

右侧使用 [aita H5 2bbe3bf](https://github.com/macsunOnes/aita/tree/2bbe3bfc3468c2e85af1b7d344fa03b40ca54050/web/client) 的 WorkDetail、OpeningCard、worksOf、媒体解析和页面样式。独立同源 iframe 隔离样式并提供移动端视口。使用系统字体回退，不请求远端字体。作品海报可由编辑器直接传给 H5。长篇作品介绍、标签、横图和预告片等字段以 H5 实际支持为准，Studio 不另写一套展示逻辑。

组件仅接收当前勾选的公开角色、编辑中的文案和媒体路径。点击开场定位到对应角色和开场 ID 的编辑框，不调用 start，不持久化玩家称呼。显示序号从 01 起，存储仍从 0 起。

升级时在 aita 的 web/client 中按锁文件安装依赖，更新 cloudflare/scripts/sync-studio-h5.mjs 的 revision，然后在 Worker 仓库根目录执行：

```sh
node cloudflare/scripts/sync-studio-h5.mjs /path/to/aita/web/client
npm run build
```

脚本只从指定 Git 提交读取组件和样式，不使用 H5 工作区未提交的修改。页面内尚未独立导出的片段按源码边界提取，边界变化时构建中止。提交生成的 JS、CSS 和授权文件。用内置浏览器检查角色展开、开场选择、返回及草稿联动。
