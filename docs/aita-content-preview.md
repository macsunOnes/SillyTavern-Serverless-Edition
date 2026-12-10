# aita 角色管理独立预发布站

管理站位于 `/aita/characters`。此 Worker 运行 ST fork 中的 aita 内容管理与剧情模块。网页支持上传 V2 JSON、带 ST 元数据的 PNG 和独立世界书 JSON，编辑角色设定、开场和世界书，校验开场与命中，试跑文本续写并发布。角色发布记录在同一剧情服务 D1 中保存卡片和世界书快照。原始上传保留在独立私有 R2。

App 的角色列表与故事入口读取已生效的角色发布快照。草稿保存在同一服务的管理层，普通剧情客户端只能读取目录和自己的故事。已有版本可以回读和回退，首次发布只读取新目录。预发布独立部署从空目录开始，先发布角色再用 App 验收。

## 部署

使用 `wrangler.aita-content-preview.jsonc` 的预发布 Worker 和资源。发布前执行以下命令。

```sh
node cloudflare/scripts/build-aita-content.mjs
wrangler d1 migrations apply DB --remote --config wrangler.aita-content-preview.jsonc
wrangler deploy --config wrangler.aita-content-preview.jsonc
```

预发布配置需要两把作用域独立的 Worker Secret。网页使用管理员凭据，App 联测使用单独的测试令牌。两者都只在指定预发布环境使用。生产管理入口沿用 ST Worker 的 Access 鉴权及编辑、发布主体列表。

本地回归命令为 `npm run check:worker` 和 `npm run test:worker -- tests/worker/aita-content.test.ts tests/worker/liveavatar-story.test.ts`。验收路径是导入、草稿修改、开场与世界书预览、发布后 App 读取、历史版本继续读取，以及回退。跨环境访问和匿名管理请求应被拒绝。

## 紧凑编辑工作台

[DESIGN.md](aita-character-workbench/DESIGN.md) 描述 Airtable 风格参考在 aita 的具体应用。角色设定、开场与对话、角色封面、世界书、正则规则和对话预设使用六个固定页签。多条记录在列表中切换，当前记录的字段平铺显示。桌面保留剧情试玩的右栏，窄屏按阅读顺序显示。

保存草稿会保留 ST 卡的原始扩展字段，并将刊登封面的引用、有效世界书、对话预设和音色写进专用的发布快照。原卡和刊登封面分别存储，App 通过账号验证后的发布目录获取 JPEG。最新发布版本用于新故事，已有故事继续引用其开始时的版本。

网页和 App 共用角色提示词、有效世界书、预设和剧情解析。世界书支持有限正则、主次词条件、插入位置、递归、概率和分组。ST 定时、向量、脚本以及扩展专用动作留在导入字段中。专属正则可在浏览器跑样例。显式打开 aita 正文开关后，仅使用受限制的文本规则。对话预设元数据中只保存平台允许的生成参数和提示词字段。音色由该角色的版本指定，空白时取环境默认音色。
