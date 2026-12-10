---
name: aita 角色工作台
description: 紧凑、平铺的角色内容管理和剧情试玩界面。
colors:
  canvas: "#F4F6F7"
  surface: "#FFFFFF"
  rail: "#ECF0F1"
  border: "#D9DFE1"
  ink: "#202A31"
  muted: "#525F67"
  primary: "#9E432F"
  accent-ink: "#803727"
  selected: "#F3E5DE"
  danger: "#993B32"
spacing:
  header-height: 50px
  rail-width: 158px
  preview-width: 341px
  panel-padding: 12px
  control-gap: 8px
  desktop-control-height: 34px
  touch-button-height: 44px
typography:
  font-family: system-ui
  heading: 20px
  body: 14px
  meta: 12px
radius:
  control: 6px
  panel: 8px
---

# 布局

角色目录、六页签编辑和剧情试玩在桌面并排。以 GetDesign 的 Airtable 参考为基础，使用白色编辑面、浅灰辅助面、细分隔线和紧凑的记录列表。栏宽、系统字体和暖色操作状态沿用 aita。顶部识别 aita 和环境。编辑页头放角色名、草稿修订、保存和发布，版本记录在编辑区底部。试玩区保留当前封面、开场、输入、模型回复和世界书命中。

窄屏依次显示角色目录、编辑、试玩。六个页签换行，所有操作可直接点按。长列表自身滚动，字段列在窄屏合并。页签切换时记住该角色当前选中的条目。

[GetDesign Airtable DESIGN.md](https://getdesign.md/airtable/design-md)

# 信息层级

- 六个页签顺序为角色设定、开场与对话、角色封面、世界书、正则规则、对话预设。
- 普通字段平铺，以行间距和分隔线区分小节。必读信息、兼容状态和高级参数可直接查看。
- 开场、世界书条目、正则规则和提示词都有记录列表。选中后，完整表单始终占据相邻或下方的编辑区。列表用于切换记录。普通编辑与试玩视图使用固定区域，页面没有折叠面板。
- 结构化字段优先。原始 JSON 在各页底部使用较短文本区，支持修改并保留扩展。
- 选中状态用暖色实底和深色文本。数量、来源及构建状态使用 12 px 辅助文字。错误靠近当前操作。
- 桌面控件高约 34 px。窄屏常用按钮保留 44 px 点击高度。无论尺寸，主操作和记录名有键盘焦点样式。

# 验收

在 1440 px 桌面检查三栏、六页签、选中项的平铺字段、保存以及真实试玩。在 390 px 检查页签换行、记录列表可达、选中后的同一组字段、可触达的试玩和无横向溢出。检查 DOM 不包含折叠面板。
