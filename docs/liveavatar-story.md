# LiveAvatar 剧情联测

私有站点的 `/api/liveavatar/story/` 由 SillyTavern Worker 提供。应用沿用站点的 Cloudflare Access 身份。剧情卡和世界书从同一套数据绑定读取，对话使用现有 Chat 能力。故事按 Access 身份保存在 D1。同一身份可以新建、列出并恢复历史故事。上下文窗口与保存的完整文本记录分别维护。

`start` 返回开场，`list` 和 `resume` 分别返回会话摘要与所选会话的文本记录，`say` 和 `choose` 以 NDJSON 返回正文预览、按段音频和最终状态，`options` 只刷新行动建议。`transcribe` 接收 App 松手后上传的 AAC/M4A 录音，再由 App 发起下一轮剧情。这些路由使用同一套 Access 和同源校验。录音和 MP3 分片不写入 D1。重开历史故事时显示语音对应的文字。

部署前给目标 D1 应用新增迁移。Worker Secrets 提供 `FISH_AUDIO_API_KEY` 和 `FISH_AUDIO_VOICE_ID`，供固定的 Fish Audio 合成和转写端点使用。Web 版 SillyTavern 和 LiveAvatar 的生产账号服务使用各自既有路由。

## 多角色 App 联测

应用通过 `POST /api/liveavatar/story/characters` 获取已登记且导入的角色、发布 ID 与可用开场。角色清单不返回原卡提示词或网页渲染规则。`start` 接受 `character_id`、`release_id` 和 `opening_id`，故事列表可以按角色过滤。旧客户端省略角色时沿用苏清漪。

统一快照包含场景、状态、带类型的正文块与 `actions`。应用使用 `action_set_id` 和 `action_id` 选择本轮行动。刷新后旧集合返回 409。苏晚棠沿用卡片的 14 字行动限制，续写只有换场时才需提供场景标签。加上迁移 0004 后，同场继承与换场结果随已提交快照保存，恢复故事无需重跑模型。

## 玩家称呼

`start`、`say` 和 `suggestions` 可携带 `player_name`，来源为 aita 当前账号的用户名。角色卡、世界书和新开场中的 `{{user}}` 使用该值，缺省时沿用「你」。模型可按情节自然称呼玩家，角色卡里写定的关系称谓仍可使用。

改名后，下一次生成请求使用当前用户名。已保存的开场和回合按原快照恢复，故事归属与语音缓存继续按现有凭据处理。`player_name` 只参与称呼和模型上下文。

部署讨论与 App 验收集中在 [aita #97](https://github.com/macsunOnes/aita/issues/97)，架构见 [#99](https://github.com/macsunOnes/aita/issues/99)。
