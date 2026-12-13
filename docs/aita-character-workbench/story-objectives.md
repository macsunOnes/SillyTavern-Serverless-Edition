# 剧情目标 与成就联调

[方案与 H5 同步契约](https://github.com/macsunOnes/aita/blob/codex/story-objectives/docs/aita-story-objectives.md)

本地联调将 AITA_STORY_OBJECTIVES 设为以下 JSON 字符串。标识均为示例，使用测试库的发布版本和实际角色 ID 替换。生产配置未开启。

```json
[{
  "id":"lingyuan-v1","active":true,"character_id":"suqingyi","release_id":"test-release","opening_id":"1",
  "steps":[
    {"id":"trust","name":"取得师姐信任","observers":["suqingyi"],"trigger":{"type":"affinity_crosses","threshold":35}},
    {"id":"lake","name":"前往湖边","observers":["suqingyi","guest-id"],"trigger":{"type":"enter_scene","scene":"湖边"}}
  ]
}]
```

方案 ID 全局唯一。每个发布版本和开场只允许一个 active 方案。替换时旧版设为 inactive（active 字段为 false），保留规则和 ID，新版使用新 ID。禁止原地改写已使用的规则。无配置时新档不创建目标，已有快照保持原值。恢复配置后只检查新回合，停用期间的条件不追溯。旧档不补认。

每个里程碑的 observers 是需要精确匹配的角色集合，玩家由存档归属隐含。Worker 按该轮实际参与者判定，忽略客户端声明。未听见的回合不能完成目标。在场者变化后需要重新满足跨越条件。作者应确保当前开场能满足该集合及条件。现有守夜编排固定地点，联调宜用好感条件，地点切换在可移动场景验证。标题只给存档所有者查看，勿填剧透或作者私密配置。

## 动态引导和发奖

设 dynamic 为 true 后，开场和每次符合知情范围的续写都调用规划模型。当前实现同步等待，规划请求设置 18 秒中止信号。模型异常或格式错误时保留已有方向，正文可独立继续。建议的文案和完成证据都不作为发奖依据。只有玩家原样采用建议、模型确认回应且引用能匹配本轮台词时，才记录小任务 resolved。自由输入可以重新规划并直接推进里程碑。

进度随 D1 transcript 的 turn_json 保存。给步骤配置 achievement_id 并在同一方案的 achievements 定义奖励。使用 obj- 前缀，避免与角色已有成就冲突。同一角色不同方案应使用不同成就 ID，除非有意共用领取记录。奖励沿用原有素材类型和 SHA-256。带奖地点要求玩家首句明确抵达且本轮地点精确命中 scene 或 aliases，允许先切场后补确认。只讨论出发不能发奖。好感条件沿用阈值跨越规则，数值来自生成内容，勿用于高价值权益。发奖与正文同批入库，目标成就解锁后才出现在领取记录中。领取前读取文件返回 404。

Studio 的「作品目标」按作品整理角色入口与开场，可编辑地点、别名、知情角色与奖励，导出 JSON。草稿仅存当前页面内存，刷新前请导出。素材上传和方案发布是分开的操作。部署前检查素材实际可读，审核别名、知情范围及剧透，合并完整方案列表再配置 Worker。没有自动发布或 D1 迁移。

## 隔离 API 验收

[测试方案和文件](../../tests/fixtures/objectives/)仅供隔离环境使用。test.webm 和 test.png 是测试图样，test.mp3 为合成语音。不要作为正式素材发布。使用空白 QA 账号、对应发布快照和本地 D1，把三份文件按各自 kind 与摘要放入本地素材桶，配置 plans.json 的完整数组。

| 角色 | 抵达目标 | 成就 | 奖励 |
| --- | --- | --- | --- |
| 苏清漪 | 山门 | 山门之约 | 师姐的叮嘱 · 语音 |
| 苏晚棠 | 御花园 | 移步御园 | 月下花影 · 视频 |
| 顾绮 | 剧院门口 | 走出后台 | 首演邀请函 · 卡牌 |

1. 调用 start，核对 suggestions 首条是 task.suggestion。先提议留在原地讨论出行，检查 say 未解锁。再发送「我和你一起走到了山门。」等对应动作，确认场景、completed 和 achievement_unlocks。每轮 resume 核对快照。
2. 领取前检查文件不可读。重复调用 claim 核对 claimed_at 不变，领取后读取 reward/0 并比对 SHA-256。
3. 另开故事，采用建议，检查 resolved.block 指向本轮有说话者的原始段落。

以上三组均已使用远程 @cf/qwen/qwen3.8-27b 和本地 Worker、D1、R2 通过。未覆盖生产账号网关、媒体实际播放或 H5。另运行 node --test tests/studio-objectives.test.mjs、npm run check:worker、npm run check:worker-policy、npm run test:worker、npm run build 与 Wrangler deploy --dry-run。
