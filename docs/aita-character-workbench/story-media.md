# 角色素材与开场视频

Studio 的「角色素材」页负责入库、预览和更新角色的素材绑定。封面沿用角色现有配置，素材库可预览、上传或选用已有的 Vlog、头像、卡牌、场景待机和开场视频。同一类型的相同文件共用一个 SHA-256 引用，重复上传不会覆盖已入库对象。更新视频时上传新版，修改绑定并发布。移出角色只解除草稿引用，原文件可继续供其他角色及已发布版本使用。

在「开场白与对话」为主开场和各备用开场选视频，指定手动或新故事自动播放。在「角色素材」按开场地点选择循环待机。新故事按选择的开场播放，恢复历史保留手动重播。自动播放以静音开始，手动重播可以听到片中声音。跳过、播完或加载失败后恢复当前场景的待机。缺少场景待机时回到原有待机或封面。

## 接口与数据归属

- 角色卡使用 SillyTavern V2 的 `data.extensions` 保存 aita 的 `aita_media` 引用。开场正文、角色卡原有字段和世界书继续沿用现有格式。媒体文件写入剧情 Worker 现有的私有 R2 绑定 `AITA_CONTENT_MEDIA`，对象键为 `aita-character-media/<素材类型>/<SHA-256>`。发布前验证所有引用可读。更换绑定或发布新版不会重写旧对象，已开始的故事沿用原角色发布版本。
- Studio 使用管理员登录，通过 `/api/aita-content/media/:kind` 上传和选择素材。App 使用 aita 账号，按故事固定的角色发布版本读取 `/v1/story/opening-video/:id/:release/:opening` 和 `/v1/story/scene-video/:id/:release/:asset`。媒体支持单范围读取。
- `POST /v1/story/start` 和非 `unchanged` 的增量恢复响应返回 `story_media`。其中 `opening_video` 包含相对 API 路径 `path` 与 `autoplay`，`scene_videos` 按地点给出相对 API 路径。客户端和故事正文一同缓存媒体引用。

## 上传格式

| 素材用途 | Studio 接收格式 | 限制 |
| --- | --- | --- |
| 开场视频、Vlog | MP4，H.264 Baseline／Main／High，有声用 AAC-LC | 单文件最大 24 MiB。启用快速开始，让 `moov` 位于首个媒体数据块之前。 |
| 场景待机 | MP4，H.264 Baseline／Main／High | 单文件最大 24 MiB，移除音轨并启用快速开始。既有取景和循环规格按场景交付约定。 |
| 头像、卡牌 | JPEG 或 PNG | 单文件最大 5 MiB。 |
| 角色封面 | JPEG | Studio 保存时沿用角色封面的 JPEG 转换和入库流程。 |

建议导出 8 位 `yuv420p`，保留符合场景构图的源画幅。服务端校验容器和轨道信息，成片验收还应覆盖客户端首帧、画音和循环。现有 MOV 引用可继续读取。苏清漪的包内原片已经是无音轨 H.264，可保留原画幅和帧率，只换 MP4 容器。

Android 原生媒体框架和新版 iOS Safari 支持 WebM。当前 iOS App 使用 AVFoundation 播放剧情视频，角色预制视频统一交付 MP4。原直播回复归档继续用既有 WebM 回放链路。 [Android 支持格式](https://developer.android.com/media/platform/supported-formats) · [iOS Safari 的 WebM 支持](https://webkit.org/blog/15063/webkit-features-in-safari-17-4/) · [Apple 对 AVFoundation 的说明](https://developer.apple.com/forums/thread/793064)

```sh
# 将已符合 H.264 规格的原待机片封装为 MP4，保留编码和画面
ffmpeg -i idle.mov -map 0:v:0 -c:v copy -an -movflags +faststart idle.mp4

# 转换有声开场片
ffmpeg -i opening.webm -map 0:v:0 -map '0:a:0?' -c:v libx264 -pix_fmt yuv420p \
  -c:a aac -profile:a aac_low -movflags +faststart opening.mp4
```

## 验收顺序

1. 苏清漪用 App 的原始素材 `SuQingyiStoryIdleFull.mov` 核对外门杂役院待机的登记与播放。正式剧情 Worker 的两个内容桶目前未找到此视频。
2. 苏晚棠用御书房验证手动开场，用汴州灾民营验证新建故事自动开场。两处使用各自的开场片和待机片，检查跳过、播完、重播、回到该地点待机，以及切换到没有绑定视频的开场。
3. 在本机隔离工作台使用两张实际角色卡的副本与测试视频验收。正式开场片和场景待机准备就绪后，使用实际素材复验 Studio 与 App，再发布。

剧情节点解锁和成就奖品留到后续阶段。
