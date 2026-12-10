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
