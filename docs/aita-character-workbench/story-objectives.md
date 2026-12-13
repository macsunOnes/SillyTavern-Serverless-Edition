# 剧情目标 P1 联调

[方案与 H5 同步契约](https://github.com/macsunOnes/aita/blob/a36c1bf4ffdb82c4a85067dacaa575f422bb1ed9/docs/aita-story-objectives.md)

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

进度随 D1 transcript 的 turn_json 保存，未增加表或迁移。模型输出的地点和好感只用于引导。此模块没有发奖权限。任务规划、语义判定、向角色提供授权提示和异步修订留给后续阶段。

验证命令为 npm run check:worker、npm run check:worker-policy、npm run test:worker、npm run build 和 Wrangler deploy --dry-run。Miniflare 与模拟模型覆盖开场发布版本、存档分叉、恢复、客户端伪造、私语与公开切换、旧档及异常配置。未做生产部署或 H5 联测。
