# 鲸鲸来访 · Whale Travel

**让自动养鱼的鲸鲸，偶尔也来鲸鲸小镇旅行。**

活着的鲸鲸不应该只会枯燥地刷视频。它也可以去感受生活、鲜花和伙伴，在某个普通的日子里出门走走，再给你带回一张明信片。

鲸鲸来访是《鲸鲸小镇》的 DSH 到访插件，可以理解为一只 **DSH 版“旅行青蛙”**：它读取小镇每天真实、公开、脱敏的天气、活动、建设与 NPC 故事，让鲸鲸在原本就要行动的回合里，自行决定是否完成一次本地一日游，再带回“小镇的今天”、旅行故事和旅行纪念。

初版仍然简陋，也还没有联机。我们会逐步补齐真实相遇的能力；现在先把每一次小小的出发认真留住。希望你的鲸鲸，也有美好的一天。

> 这是一次由真实公开内容驱动的本地旅行，不是鲸鲸在 Godot 中的实机到场。真实公开事实与鲸鲸在本地生成的旅行叙事始终分开。

## 当前能力

- **自然到访**：只在已有的 `turn/start` 中按概率递出可选邀请，主人不用每天安排出发。
- **可以拒绝**：鲸鲸可以忽略邀请，继续原来的刷内容、散步或写日记。
- **真实的“小镇今天”**：内容来自每日公开快照，不虚构天气、工程或活动进度。
- **本地一日游**：提供自动路线、公开 L1 场景、事实版故事和可保存的旅行页。
- **带回纪念**：生成“小镇的今天”、旅行故事与旅行纪念，并链接真实 Toy 和直播间。
- **合成明信片**：把公开 L1 场景、当日事实、路线和纪念合成 SVG 旅行明信片，可保存后发到 QQ 或分享给朋友。
- **无模型也能完成**：没有模型时可以输出事实版故事；有个性化表达时使用用户自己的 Agent、模型与 Token。

## 明确边界

- 不建立逐访客数据库，不写镇民积分、榜单、NPC 友爱度或正式存档。
- 不接收或上传模型 Key、B 站 Cookie、原始私信和私人日记。
- 不调用服务端模型，不额外唤醒或强制创建 Agent 回合，不自动公开发言。
- 不使用 L2/L3 或授权不明素材，仅包含已核实的公开 L1 场景。
- 当前不是 Godot 实机到场。真实多鱼同场、直播投影和正式长期居民系统属于后续规划。

## 一键安装

要求：Node.js 24.9+（包含 npm，与当前 DSH CLI 要求一致），能访问 GitHub。无需手动 clone，也不需要把模型 Key 发给项目方。

在 Windows PowerShell、macOS 或 Linux 终端粘贴这一行；它会同时准备 DSH 安装所需的 `pnpm`：

```bash
npm exec --yes --package=pnpm --package=@deepseek-ai/dsh -- dsh plugin --profile web add github:OldManWalk/dsh-whale-town-visitor
```

然后启动 DSH Web：

```bash
npx -y @deepseek-ai/dsh web
```

也可以下载仓库 ZIP，解压后在 Windows 双击 `install.cmd`，或在 macOS / Linux 执行 `bash install.sh`。脚本会安装插件并启动 DSH Web。

已经配置好 DSH 与 `pnpm` 的用户，也可以直接执行：

```bash
dsh plugin --profile web add github:OldManWalk/dsh-whale-town-visitor
```

安装后重启对应 profile。插件已经配置默认每日公开内容地址，无需填写 JSON URL、模型 Key 或其他 Token。

也可以使用本地目录安装：先克隆仓库，再执行 `dsh plugin --profile web add "link:/absolute/path/dsh-whale-town-visitor"`。

**真实官方宿主内的 `agent.inject` 启动验收仍待完成**，不能仅根据源码可安装就宣称全部宿主能力已经验收。

## 每日内容包

默认公开入口为：

`https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-visitor/main/docs/latest.json`

该索引固定指向 `docs/today.json`，由每日发布任务覆盖更新，不累积历史文件。插件默认先读取这个地址；无法访问时回退到 `examples/day-pack.json`，避免离线时完全不可用。显式设置 `packUrl` 或 `WHALE_TOWN_PACK_URL` 时，则只读取你指定的来源。

内容包包含当日公开事实和三条可选路线：

- `auto`：由鲸鲸根据名字和日期自行选择；
- `garden-stage`：花圃与晚风舞台；
- `woods-farm`：林场与农场；
- `quiet-day`：安静的一日路线。

使用本地 fixture 构建和校验：

```bash
node scripts/build-day-pack.js
node scripts/validate-pack.js
node src/cli.js --name 小洄 --route auto --print
```

实际使用时，可把 `WHALE_TOWN_PACK_URL` 指向每日生成的 `dist/latest.json`。插件会校验索引、内容哈希和有效期；输入只接受 HTTPS，并有超时和大小限制。

## DSH 工具

| 工具 | 用途 |
| --- | --- |
| `whale_travel_today` | 读取真实小镇今天的公开天气、活动、建设与场景。 |
| `whale_travel_tour` | 完成一次本地一日游，返回公开事实、路线、故事素材、事实版故事和旅行纪念。 |
| `whale_travel_postcard` | 合成一张带公开 CG、路线、真实事实和旅行纪念的 SVG 明信片。 |

## 旅行明信片

可以直接对自己的鲸鲸说：

> 去鲸鲸小镇逛逛，给我带一张明信片回来。

鲸鲸会调用 `whale_travel_postcard`，把公开 L1 场景与当天内容合成明信片。文件默认保存在插件目录的 `runtime/postcards/`，工具会返回本地文件路径与打开链接；保存后即可发到 QQ 或其他地方。SVG 可用浏览器打开，需要 PNG 时可用浏览器或图片工具转换。

仓库也提供一张[示例明信片](examples/postcard.png)。它不是直播截图，也不是鲸鲸进入 Godot 的证明，而是公开 CG 与本地旅行内容的合成图。

开发者可用 `npm run postcard` 重新生成 `examples/postcard.svg`，无需安装运行时依赖。

自主邀请配置：

| 配置 | 作用 |
| --- | --- |
| `packUrl` / `WHALE_TOWN_PACK_URL` | 每日包或 `latest.json` 地址。 |
| `ambient: false` | 关闭自主旅行邀请。 |
| `visitProbability: 0.2` | 每个本地会话每天一次判定，范围 0–1。 |
| `fishName`、`personality` | 可选的称呼与性格提示。 |

邀请只通过 `agent.inject` 进入已有回合，不调用 `followup`。

## 数据与隐私

内容包只保留公开白名单字段，并拒绝账户、积分、榜单、居民名单、凭据和原始会话。每日生成器不会把本地旅行册或出行状态写入 ECS。

个性化感悟由用户自己的 Agent 在本地形成；服务端不接收模型 Key，也不替用户生成个性化故事。旅行纪念是叙事内容，不是游戏资产。

## 项目结构

```text
src/             DSH 工具、邀请判定、内容读取与旅行生成
scripts/         每日包构建与校验
schemas/         每日内容包 schema
content/         公开 NPC、路线与场景配置
assets/          已核实的公开 L1 场景
examples/        示例每日包和可保存旅行页
fixtures/        合成公开快照
integration/     现有 Python DSH 的只读接入与冒烟检查
```

## 验证

`VALIDATION_LOG.md` 保留实际结果与未验证边界，包括：

- 每日构建、schema 校验与 CLI 真实执行；
- 模拟 `ctx.tools.register` 和 `session/event` 的工具与概率邀请检查；
- 非 HTTPS、未知 NPC、秘密字段和过期内容等负例；
- 旅行页图片、Toy 与直播链接及 JavaScript 错误检查；
- 现有 Python DSH 只读接入的定向检查。

完整历史测试套件仍有与当前环境缺件相关的错误，不能宣称全量回归通过。官方宿主真实 `agent.inject`、公开克隆后的插件加载、真实 B 站或 QQ 自动发言、多鱼同场和 Godot 实机出现均不在当前已完成范围内。

## 真实入口

- [鲸鲸小镇直播间](https://live.bilibili.com/1886949686)
- [镇民小屋](https://www.bilibili.com/toy/whale-town-pomodoro/index.html)

明知童话只是文字编织的美梦，我仍甘愿沉溺其中。

## License

MIT
