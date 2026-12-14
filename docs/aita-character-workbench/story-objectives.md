# 剧情目标 与成就联调

[方案与 H5 同步契约](https://github.com/macsunOnes/aita/blob/codex/story-objectives/docs/aita-story-objectives.md)

本地联调将 AITA_STORY_OBJECTIVES 设为以下 JSON 字符串。标识均为示例，使用测试库的发布版本和实际角色 ID 替换。正式环境由 Studio 发布，静态 JSON 仅作联调或兼容回退。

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

## Studio 保存和发布

从角色的「开场与对话」进入「剧情设计」，或直接打开「剧情设计」并选择开场。两个区域共用开场选择，按开场 ID 区分同名地点。

- **攻略目标**按里程碑顺序推进。选择进入场景或跨过好感阈值，指定知情角色，按需添加成就与奖励。点击「添加到草稿」后再点「保存目标草稿」才可跨设备读取。「发布攻略目标」会发布本作品全部已保存的目标，仅影响新故事。移除全部步骤、保存并确认发布空方案可停用新故事的目标。角色重新发布后需按新版本核对并重建旧目标。可导出 JSON 审核。
- **剧情节点**独立触发。列表显示当前开场和全部开场共用的节点。新增节点默认仅适用于当前开场。可配置解锁视频和自动播放，从节点编辑关联成就或新建成就并选择卡牌、语音、视频奖励。保存成就后还需保存节点才能绑定。展开「管理角色全部成就与奖励」可维护其他开场共用的成就。节点及其奖励随角色草稿保存，通过「发布角色」生效。

两个区域保留各自的发布范围。里程碑与独立节点即使条件相同也会分别判定，不要重复配置同一奖励。世界书不承载进度或奖励。

将 0015_aita_objectives.sql 应用到 AITA_CONTENT，设置 AITA_OBJECTIVE_CATALOG=1。工作台和剧情 Worker 使用同一内容库，分别绑定 DB 和 STORY_CATALOG。独立的 aita_objective_drafts 保存草稿，aita_objective_releases 固定每次发布的方案。剧情进度仍由剧情库保存。作品标识复用 Studio 世界书分组键，无关联时用角色 ID。不会写入世界书或角色卡。

- GET /api/aita-content/objectives?work=… 返回 revision、published_revision、plans。PUT 同路径提交 revision 和完整 plans。首次保存使用 revision 0，冲突返回 409，请先导出本地修改再刷新。
- POST /api/aita-content/objectives/publish?work=… 只接受已保存的 revision。需要发布权限。发布时重新核对角色版本、开场和 R2 文件。整个作品在一个 D1 批次切换，重复发布同一版本不生成新记录。
- 新故事匹配入口、角色版本和开场。存量故事按 turn.objective.plan 查询固定版本。测试行使用专用 audience，普通发布不写测试范围。关闭目录开关可冻结动态推进，保留进度。回滚 Worker 时保留两张表。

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

### Studio 剧情画布

选定角色和开场后，画布从现有数据还原连线。按角色和 opening_id 筛选攻略目标，按 opening_id 筛选独立事件，并标记所有开场共用的事件。两类成就按各自的 achievement_id 查找，不根据名称合并。画布布局不写入角色卡。

- 开场素材和独立节点保存到角色草稿。场景图、待机、开场片、节点视频、成就展示图与每份奖励都能单独查看。点击素材可以预览或替换，也可以把文件拖到对应位置。
- 里程碑下方的加号可插入步骤，拖动里程碑可排序。将独立节点拖至可见的角色成就并确认可更改关联。跨开场、跨存储域及任意逻辑连线不支持。
- 目标、目标成就与其奖励改动需保存目标草稿。发布角色后，核对各开场与生效版本并重新绑定，再保存和发布作品目标。已有故事继续使用原版本。
- 模拟只按普通回合的输入条件计算当前开场首个目标和未触发的独立节点。不会调用模型、写历史或领取奖励，不覆盖守夜专用分派。

验收使用苏清漪 v14 和苏晚棠 v7 六个开场的隔离副本，核对目标、节点、成就和媒体 ID，测试待机与音频预览、替换待机并还原、角色和目标的保存与发布，逐项比较 world 和 character_book。正式环境仅发布工作台代码。
