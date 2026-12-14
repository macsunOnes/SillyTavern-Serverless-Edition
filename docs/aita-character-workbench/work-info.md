# 作品信息与同行角色

Studio 在「按作品」下显示作品信息、可用的共享世界书与角色入口。角色的攻略目标仍按角色与开场配置。作品信息独立保存、发布，绝不调用角色或世界书的保存接口。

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

作品信息与剧情试玩共用 [aita H5](https://github.com/macsunOnes/aita/tree/fa0bb82a70b6145f6d3d6e34cebfe9849b08d566/web/client) 的 App、WorkDetail、OpeningDeck 和 Reader，统一打包到 aita-tavernforge-reader.js。Studio 在 iframe 中提供预览数据、初始页面、历史栈和请求适配。直接进入试玩时，上一页为当前作品详情。返回由 H5 exitReader 和 leave 处理，时间线的故事菜单单独操作。

作品信息页选择开场会定位到文案。试玩中选择开场按角色与开场 ID 恢复分支。两个入口都不创建玩家存档。目录不可用时仍可以当前草稿预览。账号写入与退出登录不接入预览。

升级时在 aita 的 web/client 中按锁文件安装依赖，更新 cloudflare/scripts/sync-studio-h5.mjs 的 revision，然后在 Worker 仓库根目录执行：

```sh
node cloudflare/scripts/sync-studio-h5.mjs /path/to/aita/web/client
npm run build
```

脚本只从指定 Git 提交读取组件和样式，不使用 H5 工作区未提交的修改。页面内尚未独立导出的片段按源码边界提取，边界变化时构建中止。提交内含页面样式的 JS 和授权文件。用内置浏览器检查角色展开、开场选择、返回及草稿联动。
