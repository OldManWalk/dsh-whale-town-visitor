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

## 更新与校验

```sh
node <SKILL_DIR>/scripts/build-day-pack.js
node <SKILL_DIR>/scripts/validate-pack.js
node <SKILL_DIR>/scripts/validate-skill.mjs
```

每日公开内容在独立内容仓更新，与 Skill/插件代码发布分开。完整 DSH 安装与升级命令见 `README.md`。
