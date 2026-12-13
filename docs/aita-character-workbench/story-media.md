# 角色素材与开场视频

Studio 候选按 WebM 规格接收新视频。正式发布按 [视频架构与播放组件](story-video-architecture.md) 的验收顺序进行。

| 工作台分页 | 素材与绑定 |
| --- | --- |
| 基础设定 | 角色封面、头像、Vlog 和展示卡牌。 |
| 开场白与对话 | 主开场和每个备选开场各有场景图、循环待机、开场视频三个位置。已有的按地点共用待机可在同页维护。 |
| 剧情解锁 | 在剧情节点下管理节点视频，在成就与奖励下管理展示图、专属视频、专属语音和专属收藏卡。 |

空位可直接上传或选用已有文件。素材管理沿用当前工作台的样式。相同类型、相同内容共用一个 SHA-256 引用。更换素材保存到草稿，发布后生效。移除草稿中的登记或绑定后，原始文件仍可供其他角色和发布版本使用。

新故事优先静音播放开场视频。播完、跳过或加载失败后显示当前地点的循环待机。没有可播待机时显示所选开场的场景图。同一地点的不同开场各自使用其素材，其他地点继续按地点选片。场景图和待机都缺失时，沿用角色的默认画面。恢复历史保留手动重播，手动重播可以听到片中声音。

## 接口与数据归属

- 角色卡使用 SillyTavern V2 的 `data.extensions` 保存 aita 的 `aita_media` 引用。开场正文、角色卡原有字段和世界书继续沿用现有格式。媒体文件写入剧情 Worker 现有的私有 R2 绑定 `AITA_CONTENT_MEDIA`，对象键为 `aita-character-media/<素材类型>/<SHA-256>`。发布前验证所有引用可读。更换绑定或发布新版不会重写旧对象，已开始的故事沿用原角色发布版本。
- Studio 使用管理员登录，通过 `/api/aita-content/media/:kind` 上传和选择素材。App 使用 aita 账号，按故事固定的角色发布版本读取 `/v1/story/opening-video/:id/:release/:opening` 、`/v1/story/scene-video/:id/:release/:asset` 和 `/v1/story/opening-image/:id/:release/:opening`。媒体支持单范围读取。
- `POST /v1/story/start` 和非 `unchanged` 的增量恢复响应返回 `story_media`。其中 `opening_video` 包含相对 API 路径 `path` 与 `autoplay`，`scene_videos` 按地点给出相对 API 路径，`opening_image` 返回场景图路径和对应地点。开场在 `aita_media.openings[开场序号].idle_asset` 绑定待机。Worker 使用故事第 0 条记录保存的开场和当时的初始地点，将待机覆盖到该故事的 `story_media.scene_videos`。恢复和分支沿用原故事的开场。客户端按原协议缓存媒体引用。

主开场和每条备选开场各有独立的「场景图」素材位，可以上传、复用、预览或移除。场景图引用随角色版本保存。 App 恢复旧故事时，如果原版本缺少场景图和该地点的循环待机，且历史开场原文与当前发布版唯一一条开场完全相同，可以读取当前发布的对应场景图。只补齐背景引用，故事使用的角色版本、世界书和对话记录仍固定。正文游标未变化时，恢复接口可以通过空正文增量补发场景图。

## 上传格式

| 素材用途 | Studio 接收格式 | 限制 |
| --- | --- | --- |
| 开场视频、Vlog、节点视频和成就视频 | WebM，VP8，有声用 Opus | 单文件最大 24 MiB。节点视频和专属奖励在对应阶段开放。 |
| 场景待机 | WebM，VP8 | 单文件最大 24 MiB，移除音轨。取景和循环规格按场景交付约定。 |
| 开场场景图、头像、卡牌、成就展示图、专属收藏卡 | JPEG 或 PNG | 单文件最大 5 MiB。 |
| 专属语音 | MP3 | 单文件最大 8 MiB。 |
| 角色封面 | JPEG | Studio 保存时沿用角色封面的 JPEG 转换和入库流程。 |

导出使用 8 位 `yuv420p`，保留符合场景构图的源画幅和帧率。服务端校验容器与轨道，成片验收覆盖客户端首帧、画音和循环。苏清漪的包内原片为无音轨 H.264，按原画幅与帧率编码成 VP8 后入库。已发布的旧素材继续按原版本读取。

Studio 使用浏览器内置的 `<video>` 预览 WebM。iOS App 的 WebM 文件播放由现有回放所用的 WebKit 承担，Android 采用平台媒体解码。 [Android 支持格式](https://developer.android.com/media/platform/supported-formats) · [iOS Safari 的 WebM 支持](https://webkit.org/blog/15063/webkit-features-in-safari-17-4/#media)

```sh
# 待机转 WebM，保留原画幅和帧率
ffmpeg -i idle.mov -map 0:v:0 -c:v libvpx -pix_fmt yuv420p -crf 10 -b:v 0 -an idle.webm

# 开场转 WebM，保留源文件里的音轨
ffmpeg -i opening.mp4 -map 0:v:0 -map '0:a:0?' -c:v libvpx -pix_fmt yuv420p \
  -crf 10 -b:v 0 -c:a libopus opening.webm
```

## 验收顺序

1. 苏清漪用 App 的原始素材 `SuQingyiStoryIdleFull.mov` 核对外门杂役院待机的登记与播放。正式剧情 Worker 的两个内容桶目前未找到此视频。
2. 苏晚棠用御书房和汴州灾民营验证新建故事自动开场。两处使用各自的开场片和待机片，检查跳过、播完、重播、回到该地点待机，以及切换到没有绑定视频的开场。
3. 在本机隔离工作台使用两张实际角色卡的副本与测试视频验收。正式开场片和场景待机准备就绪后，使用实际素材复验 Studio 与 App，再发布。

2026-12-12，PR #48 在 iPhone 15 Pro 的联测 Build 166 上通过播放验收。应用经 USB 连接隔离 Worker，使用苏晚棠角色副本和带标识的 VP8 测试片。御书房手动播放，汴州灾民营新建时自动静音播放。两个开场都验证了跳过后回到各自待机并实际循环、重播到结束后恢复待机、清除该测试故事的客户端快照后从服务端重新进入，以及重进后再次重播和跳过。Worker 逐开场返回待机，手机核对实际播放文件的 SHA-256。测试素材留在隔离环境，正式素材验收继续记在 [Issue #119](https://github.com/macsunOnes/aita/issues/119)。

节点视频由第二阶段候选验收，并由 Worker 按故事归属和节点达成授权。第三阶段由剧情 Worker 按账号授予和领取记录授权读取奖品。 [剧情解锁与成就设计](story-unlock-design.md)
