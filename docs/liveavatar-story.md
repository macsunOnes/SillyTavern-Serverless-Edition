# LiveAvatar 剧情联测

私有站点的 `/api/liveavatar/story/` 由 SillyTavern Worker 提供。应用沿用站点的 Cloudflare Access 身份。剧情卡和世界书从同一套数据绑定读取，对话使用现有 Chat 能力。故事按 Access 身份保存在 D1。同一身份可以新建、列出并恢复历史故事。上下文窗口与保存的完整文本记录分别维护。

`start` 返回开场，`list` 和 `resume` 分别返回会话摘要与所选会话的文本记录，`say` 和 `choose` 以 NDJSON 返回正文预览、按段音频和最终状态，`options` 只刷新行动建议。`transcribe` 接收 App 松手后上传的 AAC/M4A 录音，再由 App 发起下一轮剧情。这些路由使用同一套 Access 和同源校验。录音和 MP3 分片不写入 D1。重开历史故事时显示语音对应的文字。

部署前给目标 D1 应用新增迁移。Worker Secrets 提供 `FISH_AUDIO_API_KEY` 和 `FISH_AUDIO_VOICE_ID`，供固定的 Fish Audio 合成和转写端点使用。Web 版 SillyTavern 和 LiveAvatar 的生产账号服务使用各自既有路由。
