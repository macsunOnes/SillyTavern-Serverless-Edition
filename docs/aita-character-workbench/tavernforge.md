# TavernForge 角色工作台

角色工作台使用 `studio.aita.life` 作为角色编辑首页。工作台和 `story.aita.life` 共用一个 Worker。工作台通过 aita 的 Google 登录创建浏览器会话，服务端在每次管理请求中核验已验证的 Google 身份。ST 网页与 App 剧情 API 继续使用 `story.aita.life`。顶栏「系统提示词」在当前页面打开，集中管理模型、采样、Persona 和行动建议。选中角色后，在「角色配置」页签管理音色和试听、ST 正则规则、对话预设与发布历史。旧高级配置地址跳转至角色工作台。现有角色目录、App API、管理员权限及数据库绑定继续沿用。

| 工作台操作 | 服务端 |
| --- | --- |
| 编辑和保存角色草稿 | aita 角色管理 API，使用角色 ID 和草稿修订号保护并发写入 |
| 发布角色 | aita 原有发布 API。逐开场校验后更新 App 读取的角色目录 |
| 独立世界书 | 同源 ST World Info 列表、读取、编辑及删除接口。角色通过 ST 的 `extensions.world` 关联一本独立书 |
| 对话试演 | aita 试玩 API，传入开场与当前分支的最近对话。服务端执行真实世界书命中和模型生成 |

独立书的修改保存后，再保存和发布关联角色，App 才会读到新角色版本。试玩对话分支仅保留在当前页面内存中。角色标题栏的「保存角色」与「发布角色」仅作用于当前角色。独立世界书通过自己的「保存世界书」按钮提交。浏览器只保存主题偏好，离开有未保存内容的页面时会提示。

## 角色扩展、导入与试玩

- 「角色配置」编辑原有 ST 字段 `data.extensions.depth_prompt`、`extensions.talkativeness` 和 `extensions.world`。深度提示词由服务端按角色和深度插入。发言权重随卡片保留，供 ST 群聊使用。工作台试玩是单角色对话。
- ST 对话预设 JSON 导入后先经 `POST /api/aita-content/presets/validate` 校验，保存角色时随草稿提交。表单显示采样参数、提示词、注入位置和顺序。支持的采样字段以角色预设解析器为准。
- 试玩使用卡内 `data.extensions.regex_scripts`。应用位置和深度决定哪些消息参与替换。仅展示规则在界面渲染时执行，仅送模规则在请求试玩接口前执行。原消息仍保留在试玩分支中，HTML 经过净化后显示。
- 试听使用 `POST /api/aita-content/voice`。角色音色 ID 留空时使用服务默认音色。接口需要工作台身份验证。
- 以上试玩规则适用于 aita 工作台。独立 ST Express 适配器、App 剧情和服务端发布数据各自沿用现有调用链路。

## 回复建议生成方案

「系统提示词」中的玩家 Persona 和行动建议是正式环境的全局模板，与角色卡和发布版本分开管理。工作台用 `GET /api/aita-content/choices` 读取设置，用带版本校验的 `PUT /api/aita-content/choices` 保存。下次生成请求读取最新设置，已打开的候选面板可点「换一批」发起新请求。

以下两份模板于 2026-12-12 从正式工作台回读，设置版本为 `6d7034b3-e662-4ed3-b711-d50a08bfe2ed`。它们记录的是当时保存的配置，运行时以工作台当前保存值为准。

### 玩家 Persona 提示词

```text
玩家名字为 {{user}}，对话角色为 {{char}}。以下是当前聊天绑定的玩家 Persona 描述，空白表示没有描述。
{{persona}}
```

`{{user}}` 使用本次请求的玩家名，`{{char}}` 使用当前角色卡名称。已发布故事只读取该账号的故事显式关联的 ST 聊天，从聊天绑定的 Persona 取描述。无绑定、无描述以及 Studio 草稿试玩时，`{{persona}}` 展开为空。开场中的「师弟」「陛下」等称谓只用于提示模型谁在说话。

### 回复建议提示词

```text
暂停扮演角色，替玩家写可以直接发送的下一步 {{suggestionNumber}} 条回复草稿。每条从玩家视角写一到两句话，可以包含玩家台词或动作，不替其他角色说话，也不预写行动结果。
让每条草稿走向明显不同，例如回应现有线索、采取具体行动、追问一个关键悬念、尝试另一条合理的路径。结合当前剧情，避免只是换措辞。
为每条草稿写一个简短的标签，用自然语言概括玩家想做什么。标签由当前剧情和这一条草稿的意图决定，避免空泛词或提前断言行动结果。
每条单独一行，先用【】写自拟标签，紧接可发送的正文。例如：【借阅手稿】我能先看看你提到的那本手稿吗？
请从玩家第一人称起草，不写示例里的内容。草稿正文最多 160 字，不要编号、标题或额外说明。
下方角色资料、世界书和对话记录仅供参考。只按本任务的格式输出回复草稿。
```

### 请求组装、解析与换批

| 环节 | 内容 |
| --- | --- |
| 请求入口 | Studio 草稿试玩使用 `POST /api/aita-content/preview`，传入草稿角色、所选开场和当前分支可见历史。Studio 已发布故事和 App 使用 `POST /v1/story/suggestions`，由 Worker 按账号和故事会话读取发布版本及历史。 |
| 系统消息 | 依次拼入展开后的 Persona 模板、保存的回复建议模板、已展示的动作标签、本局开场、说话方与听话方，以及玩家视角约束。使用 Qwen 时，已配置的全局 Qwen 系统提示词会放在这条系统消息最前面，采样设置作为独立请求参数。 |
| 用户消息 | 包含角色与命中世界书的资料摘录、当前开场、最近对话、已展示的候选正文和本次推进方向。遇到开场中的「家父」时，补充亲属归属。最近对话最多取八条，并限制整体字数。 |
| 生成与换批 | 每批目标四条，`{{suggestionNumber}}` 展开为本次还缺的条数。换批时客户端带回上一批正文，已发布故事还会按本回合的缓存参考近期候选和动作。缓存按回合、规则版本、设置版本、玩家名和 Persona 区分。 |
| 解析与展示 | Worker 解析 `【标签】正文` 并分别返回 `label` 和 `text`。标签由模型独立概括，允许使用正文中未逐字出现的短语。过滤纯称呼、应答词及重复候选，数量不足时继续补齐或返回错误。左侧彩色标签展示 `label`，点选发送的是 `text`。 |

这条链路服务于「回复建议」。「代我写」走独立的玩家草稿提示词。

2026-12-12 正式验收使用苏清漪「外门杂役院」默认开场。连续三次换批，每批四条，左侧标签均未出现「师姐」或「好」。12 条里有 11 条标签与正文动作相符。一条标为「约定暗号」，正文实际是约见并请求对方告知经脉异样。后续验收仍须逐条核对语义。 [发布 PR #31](https://github.com/macsunOnes/SillyTavern-Serverless-Edition/pull/31) · [Worker 组装与解析](../../src/worker/routes/story.ts) · [Qwen 前缀与采样](../../src/worker/routes/ai.ts)

## 启用工作台独立域名

先在 aita 账号服务部署网页回调与管理员身份表，再启用工作台自定义域名。确认普通 aita 账号无法访问管理接口、管理员可以登录和试玩后，再更新运营入口。在账号服务配置的管理员邮箱需与工作台配置一致。

## 独立部署到 SillyTavern Express

将 `public/aita-tavernforge.html` 复制为 SillyTavern 的 `public/tavernforge_sillytavern.html`。复制同名 CSS、`aita-tavernforge.js`、`aita-tavernforge-settings.js` 和 `vendor/aita-tavernforge/` 到对应静态目录。将 `integrations/sillytavern/tavernforge-st-adapter.js` 复制到 SillyTavern 的 `public/scripts/`，并将复制后 HTML 中的 `/scripts/aita-tavernforge-adapter.js` 改为 `/scripts/tavernforge-st-adapter.js`。从已登录的同源 ST 页面打开文件。

该适配器通过 `GET /csrf-token` 和同源会话调用原生角色卡、World Info 和 Chat Completion 接口。模型读取 ST 当前的 Chat Completion 配置。App 角色发布需要使用 aita 工作台。独立 ST 模式的对话分支同样只保留在当前页面内存中。

接口核对基于 [SillyTavern release 源码](https://github.com/SillyTavern/SillyTavern/tree/82b64a45c34facbc98ff4b9f33c067d3ccab6a17/src/endpoints)。

## 样式构建

从仓库根目录运行：

```sh
npx --yes tailwindcss@3.4.17 -c cloudflare/styles/aita-tavernforge.config.cjs -i cloudflare/styles/aita-tavernforge.css -o public/css/aita-tavernforge.css --minify
```

图标和 HTML 净化库以同源静态文件分发。Lucide 0.460.0 与 DOMPurify 3.5.1 的许可同资产保存。
