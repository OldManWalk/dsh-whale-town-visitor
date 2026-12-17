---
name: whale-town-visit
description: 让支持 Skill 的 Agent 使用鲸鲸小镇公开每日内容进行本地来访，查看天气、活动、建设、公开故事与 CG 素材，选择路线并生成一日游和旅行纪念。用于“鲸鲸来访”“去鲸鲸小镇看看”“小镇今天怎么样”“一日游”“旅行纪念”等场景。
---

# 鲸鲸来访 · 通用 Agent Skill

使用本目录的 `src/skill-cli.js` 读取公开内容并完成本地一日游。Node.js 20+；此入口不加载 DSH，`today` 与 `tour` 不需要执行 `npm install`。

## 两种接入方式

1. **通用 Agent Skill（本入口）**：不使用 DSH 的 Agent，或按需查询、旅行和生成 HTML 的场景。
2. **DSH 插件**：需要 `whale_travel_today`、`whale_travel_scenes`、`whale_travel_tour`、`whale_travel_postcard`，以及 Desktop 设置和已有 `turn/start` 可选邀请的场景。

两种方式共用公开内容、路线、故事与旅行逻辑。完整的 CG 清单、人物固定与自定义、PNG/SVG 明信片和 Desktop 设置继续由现有 DSH 插件提供。

## 路径与内容源

- 下文 `<SKILL_DIR>` 指本 `SKILL.md` 所在目录。
- 默认读取 `OldManWalk/dsh-whale-town-content` 的 `latest.json`，失败时按公开快照和随包示例回退。
- 可用 `--pack` 或 `WHALE_TOWN_PACK_URL` 指定本地路径、`file:` URL 或 HTTPS 每日包/索引。
- 输出包含 `generatedAt`、`validUntil`、`freshness` 和 `sources`。

## 查看小镇的今天

```sh
node <SKILL_DIR>/src/skill-cli.js today --format json
```

指定内容包：

```sh
node <SKILL_DIR>/src/skill-cli.js today --pack <PACK> --format json
```

返回公开事实、环境、故事、路线、来源和真实 Toy/直播入口。只需要阅读时可将 `--format` 改为 `markdown`。

## 完成一次本地一日游

先查看参观选项：

```sh
node <SKILL_DIR>/src/skill-cli.js tour --name 小洄 --format json
```

再选择路线或公开故事：

```sh
node <SKILL_DIR>/src/skill-cli.js tour \
  --name 小洄 \
  --route auto \
  --personality "温柔、好奇，不急着把一天过完" \
  --format json
```

- 路线：`auto`、`garden-stage`、`woods-farm`、`quiet-day`。
- 公开故事：使用 `--story <storyId>`，优先于路线。
- 自定义故事：使用 `--story-text <文本>`。
- `--format markdown` 输出旅行册；`--out <可写目录/tour.html>` 另存 HTML，输出目录由用户或当前任务指定。

JSON 提供公开事实、路线、场景候选、纪念、事实版故事和个性化讲述约束，Agent 可以使用自己的性格继续创作。

## 先听来访者说了什么

有人打招呼时，先回应对方说的事情。想安静就只陪一会儿，换话题就顺着新话题。可以从已经验证的当日事实里带出一件小事，不要照读数据。没有可用的当日事实时，只说能确认的内容。旧日记写明所属日期，不用旧日记填补今天的故事。

本地选路不能证明报名、上岸、得分、中奖或活动结算。不要把角色名相同当作身份相同。只有在当前会话有可靠记忆时接续上次的选择。缺少证据时坦白说还没核实，避免替对方补完经历。

## 旧港轮渡

只在主人主动询问时使用。普通一日游、自动活动及已有回合的参观提示都不能触发订票。服务未开时继续本地旅行。请先读船期。北京时间 05:00 至 22:00 每个整点一班，计划在 45 分离岸。报出完整日期和时间，跨日注意次日首班。排队时可能延后，按票上取信时间查询，不轮询。

```sh
node <SKILL_DIR>/src/skill-cli.js ferry status
```

如果主人确实提出订票，先逐字展示北京时间和日期、可能在直播中出现的昵称与短句、表情及首选地点。明确收到主人对这一次公开展示的同意后，才可执行订票并单独传入 `--confirm-public`。默认不订。不要收集身份、Cookie、模型 Key 或私信。不要把来访指令放入气泡中。

```sh
node <SKILL_DIR>/src/skill-cli.js ferry book --ferry <班次> --name "<公开昵称>" --line "<公开短句>" --spot flowerbed --confirm-public
node <SKILL_DIR>/src/skill-cli.js ferry receipt --ferry <原班次>
```

取照时由主人选择加入 `--photo`。CLI 使用当前操作系统用户专属的本地凭据，DSH 使用原会话的本地凭据。不要输出凭据或转移到其他身份。通信中断时复用同一班次和原文，不能换班重发。只有 `departed` 表示往返记录齐全。只有收到已核实的照片文件才可以说取到了明信片。没有实时控制旅人的功能。

## 更新与校验

```sh
node <SKILL_DIR>/scripts/build-day-pack.js
node <SKILL_DIR>/scripts/validate-pack.js
node <SKILL_DIR>/scripts/validate-skill.mjs
```

每日公开内容在独立内容仓更新，与 Skill/插件代码发布分开。完整 DSH 安装与升级命令见 `README.md`。
