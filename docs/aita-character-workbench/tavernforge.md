# TavernForge 角色工作台

正式角色工作台使用 `story.aita.life/aita/characters` 作为角色编辑首页。顶栏「系统提示词」在当前页面打开，集中管理模型、采样、Persona 和行动建议。选中角色后，在「角色配置」页签管理音色和试听、ST 正则规则、对话预设与发布历史。旧高级配置地址跳转至角色工作台。现有角色目录、App API、管理员权限及数据库绑定继续沿用。

| 工作台操作 | 服务端 |
| --- | --- |
| 编辑和保存角色草稿 | aita 角色管理 API，使用角色 ID 和草稿修订号保护并发写入 |
| 发布角色 | aita 原有发布 API。逐开场校验后更新 App 读取的角色目录 |
| 独立世界书 | 同源 ST World Info 列表、读取、编辑及删除接口。角色通过 ST 的 `extensions.world` 关联一本独立书 |
| 对话试演 | aita 试玩 API，传入开场与当前分支的最近对话。服务端执行真实世界书命中和模型生成 |

独立书的修改保存后，再保存和发布关联角色，App 才会读到新角色版本。试玩对话分支仅保留在当前页面内存中。角色标题栏的「保存角色」与「发布角色」仅作用于当前角色。独立世界书通过自己的「保存世界书」按钮提交。浏览器只保存主题偏好，离开有未保存内容的页面时会提示。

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
