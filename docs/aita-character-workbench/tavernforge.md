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

### Studio 剧情画布

在角色的「剧情设计」里选择开场。拖动节点移动位置，拖空白平移，滚轮以指针为中心缩放。单击节点就地查看参数，双击进入编辑。将端口拖到空白处可在落点选择关联类型，按 Esc 取消。开场节点使用当前开场场景图，图片和视频按原比例完整显示。在「编辑参数」或「预览与更换」里改内容。「适应」把全部节点带回视野，「自动排版」重新排列当前开场。

- 场景图、循环待机、开场视频、节点视频、成就展示图、卡牌、语音和视频奖励各自独立。虚线代表空素材位。用「＋ 素材」添加待连线素材，拖动端口到兼容节点，可反向拖线。单项绑定替换前需确认。
- 开场连接里程碑可指定第一步，里程碑之间连接会调整先后顺序。独立剧情节点可以关联角色成就。攻略目标成就和角色成就沿用各自的存储与发布流程。连线不新增条件分支或循环执行。
- 拖动、缩放和素材创作提示词只更新个人布局。提示词供编辑参考，不会进入模型上下文。角色素材、独立节点及角色成就改动保存到角色草稿，需发布角色。攻略目标改动需保存目标草稿并发布攻略目标。
- Studio 通过 GET / PUT `/api/aita-content/:id/plot-layout/:opening` 读取或按版本保存当前编辑者的布局。开场编号沿用主开场 0 和备选序号。重新编排开场编号后应核对布局。版本冲突时刷新页面读取最新布局。

### 多剧情检索

「剧情目录」按当前角色汇总各开场绑定的里程碑、独立剧情节点、成就与素材。可以输入多个以空格分隔的关键词，例如「汴州 赈粮册」，再按开场范围和类型筛选。素材空位包含可选项，不代表发布错误。未连线的个人素材留在各自画布。

结果每次显示 50 项。单击结果或按回车定位，跨开场时沿用原有的开场切换。单击节点再选「只看关联」可缩小查看范围。「返回全图」恢复聚焦前的视图。检索不会保存或发布内容，聚焦时编辑参数仍遵循原有保存规则。
