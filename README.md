# 鲸鲸来访 · Whale Travel

**让你的角色，偶尔也来鲸鲸小镇旅行。**

活着的角色不应该只会枯燥地刷视频。它也可以去感受生活、鲜花和伙伴，在某个普通的日子里出门走走，再给你带回一张明信片。

鲸鲸来访是《鲸鲸小镇》的 DSH 到访插件，可以理解为一只**由你自定义角色的“旅行青蛙”**。角色不限于鲸鲸：它可以是你的原创角色、Agent 人设，或一个刚刚取好名字的旅人。插件读取小镇每天真实、公开、脱敏的内容，由你的 DSH 按角色人设讲述旅行，再把镇民小人、天气与风景、旅行纪念和故事素材合成明信片。

初版仍然简陋，也还没有联机。现在先认真留住每一次小小的出发。希望你的角色，也有美好的一天。

> 这是由真实公开内容驱动的本地旅行，不是角色在 Godot 中的实机到场。真实公开情境与 DSH 在本地生成的角色叙事始终分开。

## 当前能力

- **任意自定义人设**：名字、性格和说话方式由用户自己的 DSH 决定，不局限于鲸鲸。
- **固定镇民小人**：默认使用公开 Character `V046`，每天保持不变；用户也可以更换内置编号或自己的像素画。
- **天气与风景入画**：按地点、季节、昼夜和真实天气观测选择公开 L1 情境图，镇民按场景 `ownerFoot` 站位。资料不匹配时使用中性近景，不伪造天气。
- **符合人设的故事**：提供路线、事实版故事和模型讲述素材，由用户自己的模型完成个性化表达。
- **NPC 相遇才使用立绘**：普通旅行不让 NPC 入画；只有明确选择相应 NPC 故事时，才使用对应的正式立绘。
- **可选推广二维码**：默认附 Toy 与 B 站直播间的小二维码；Desktop 设置页可持久关闭，也可单次覆盖。
- **只做本地主动旅行**：不自动注入、不额外唤醒，由用户在自己的 DSH 会话里发起。

## 明确边界

- 不建立逐访客数据库，不写镇民积分、榜单、NPC 友爱度或正式存档。
- 不接收或上传模型 Key、B 站 Cookie、原始私信、私人日记或用户自定义小人。
- 不调用服务端模型；个性化故事使用用户自己的 DSH、模型与 Token。
- 不使用 R01–R128 的付费原生分层文件。购买使用权不等于公开再分发权，本插件只随包提供可公开的 Character。
- 本期明确不做真实 `agent.inject`、多鱼同场、直播投影和 Godot 实机到场。

## 一键安装

要求：Node.js 24.9+（包含 npm，与当前 DSH CLI 要求一致），能访问 GitHub。无需手动 clone，也不需要把模型 Key 发给项目方。

在 Windows PowerShell、macOS 或 Linux 终端执行：

```bash
npm exec --yes --package=pnpm --package=@deepseek-ai/dsh -- dsh plugin --profile web add github:OldManWalk/dsh-whale-town-visitor
```

然后启动 DSH Web：

```bash
npx -y @deepseek-ai/dsh web
```

也可以下载仓库 ZIP，解压后在 Windows 双击 `install.cmd`，或在 macOS / Linux 执行 `bash install.sh`。

已经配置好 DSH 与 `pnpm` 的用户，也可以直接执行：

```bash
dsh plugin --profile web add github:OldManWalk/dsh-whale-town-visitor
```

本地目录安装：先克隆仓库，再执行 `dsh plugin --profile web add "link:/absolute/path/dsh-whale-town-visitor"`。

## 怎么玩

直接对自己的 DSH 说：

> 让我的角色“小洄”去鲸鲸小镇旅行。它温柔、好奇，喜欢观察植物。按这个人设带回故事和一张明信片。

也可以只说：

> 去鲸鲸小镇逛逛，给我带一张明信片回来。

DSH 会使用 `whale_travel_tour` 形成旅行，并用 `whale_travel_postcard` 合成图片。没有模型时可以返回事实版故事；有个性化表达时，由用户自己的 DSH 按人设继续讲述。

### Desktop 设置页（推荐）

在 DSH Desktop 或 Web 中打开 **插件 → dsh-whale-travel → whale-travel 的配置**，可以直接完成：

- 用开关选择之后是否默认带二维码；
- 从 20 个内置镇民中选择默认小人；
- 点击“选择像素 PNG”使用自己的透明像素画，并查看预览；
- 点击“恢复默认 V046”清除自定义图片并恢复默认；
- 点击“保存设置”持久保存，重启后仍保留。

设置先保留为草稿，保存时才写入本机插件配置。单次工具调用仍可传 `includeQRCodes` 等参数覆盖默认值。

### 默认小人固定，也可以换

默认镇民是 **`V046`（粉衣浅发镇民）**，每天不会自动变化。它来自游戏实际使用的公开 `open_visitors.png` Character 图集，不是珂洛或其他 NPC。

用户可在设置页另选，也可明确说“换一个镇民小人”，从 20 个公开编号中选择；还可以直接指定 `characterId`，例如 `V003`、`V033`、`V108`。选择保存在本机插件配置或 `runtime/identity.json`，之后每次旅行默认保持一致。

### 用自己的像素小人替换

推荐使用设置页的“选择像素 PNG”，无需理解 Character 分层，也不需要修改源码或手动复制文件。

图片建议使用**透明背景 PNG**，推荐 **24×26、48×52 或 96×104** 的相同比例画布，脚底位于底边中央。设置页图片限制 **512 KB**，只作为本机插件偏好使用，不上传。保存后显示“自定义像素小人”，恢复默认可随时清除。

也保留手动替换方式：把 PNG 放到 `runtime/custom-character.png`，删除或移走后恢复内置编号。`runtime/` 不进入 Git 发布包；高级配置可用 `customCharacterPath` 指定另一个本机 PNG 路径。手动路径模式允许最大 2 MB。

这些图片不会写入 ECS、Toy、直播衣柜或游戏存档。

### NPC 相遇与普通旅行不同

普通明信片只有镇民和风景。只有用户或 DSH 明确要讲述某次 NPC 相遇时，才设置 `npcId`，例如：

> 让小洄在花圃遇见珂洛，用她的正式立绘做一张明信片，不要其他 NPC。

可用编号：`whale`、`claude`、`xiaomai`、`gpt`、`kimi`、`doubao`、`dounai`、`xiaoke`、`xiaoqian`。默认 `none`。是否相遇、在哪里相遇、发生什么故事都由用户自己的 DSH 决定，插件不检查预设路线，也不替用户安排事件。

### 明信片与二维码

画面包含：

- 符合地点、季节、时段和天气的公开情境画；
- 按 `ownerFoot` 站位的固定或自定义镇民；
- 仅在相遇时出现的 NPC 正式立绘；
- 一句符合角色人设的短句，可用 `memoryLine` 指定；
- 日期、角色名和一件旅行小纪念；
- 默认两个小二维码，分别前往 Toy 与直播间。

不想带二维码时，可在 Desktop 设置页关闭“生成明信片时包含二维码”，也可对 DSH 说“生成一张不带二维码的明信片”，让本次调用使用 `includeQRCodes: false`。二维码在本地生成，只打开真实公开入口，不包含账户信息。

文件默认保存在 `runtime/postcards/`。SVG 可用浏览器打开，也可用图片工具转成 PNG。仓库提供一张[示例明信片](examples/postcard.png)；它是公开情境与角色的本地合成图，不是直播截图或实机到场证明。

## 每日公开内容

默认入口：

`https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-visitor/main/docs/latest.json`

该索引固定指向 `docs/today.json`，每天覆盖更新，不累积历史文件。插件默认先读取这个地址；无法访问时回退到 `examples/day-pack.json`。显式设置 `packUrl` 或 `WHALE_TOWN_PACK_URL` 时，则只读取指定来源。

候选路线只用于提供上下文，不代表事件已经发生：

- `auto`：由角色根据名字和日期选择；
- `garden-stage`：花圃与晚风舞台；
- `woods-farm`：林场与农场；
- `quiet-day`：安静的一日路线。

每日包会校验索引、内容哈希和有效期，并保留公开 `environment`（季节、昼夜、天气观测）。输入只接受 HTTPS，有超时和大小限制。过期内容会明确标记；缺少相符场景时使用中性近景，不冒充天气实况。

## DSH 工具

| 工具 | 用途 |
| --- | --- |
| `whale_travel_today` | 读取真实小镇今天的公开天气、活动、建设与场景。 |
| `whale_travel_scenes` | 列出 18 张公开 CG、站位、20 个镇民编号和 9 位 NPC，供用户 DSH 自由选择。 |
| `whale_travel_tour` | 提供公开事实、候选路线和 NPC 上下文；实际角色、故事和事件由用户 DSH 决定。 |
| `whale_travel_postcard` | 合成固定或自定义镇民、公开情境、可选 NPC 立绘和可选二维码。 |

主要参数：

| 参数 | 作用 |
| --- | --- |
| `characterName` | 任意角色名字；旧参数 `fishName` 仍兼容。 |
| `personality` | 角色人设、性格和说话方式。 |
| `characterId` | 内置镇民编号，默认 `V046`，之后本地固定。 |
| `changeCharacter` | 仅在用户明确要求换人时为 `true`。 |
| `sceneId` | 由用户 DSH 按故事直接选择公开 CG；留空才按地点和天气匹配。 |
| `location` | 未指定 `sceneId` 时使用的地点。 |
| `npcId` | 默认 `none`；只有讲述相遇时才选 NPC。 |
| `storyText` | 用户 DSH 写好的故事，原样返回，不改写。 |
| `memoryLine` | 用户 DSH 写的一句不超过 24 字的短句。 |
| `keepsakeName` | 用户 DSH 为这次故事命名的纪念。 |
| `includeQRCodes` | 是否带 Toy / 直播二维码，默认 `true`。 |
| `routeId` | 默认 `auto`，也可指定三条路线之一。 |
| `packUrl` / `WHALE_TOWN_PACK_URL` | 可选的每日包或 `latest.json` 地址。 |

## 数据与隐私

每日内容包只保留公开白名单字段，并拒绝账户、积分、榜单、居民名单、凭据和原始会话。每日生成器不会把本地旅行册或出行状态写入 ECS。

本机偏好只保存镇民编号、二维码开关和用户主动选择的像素 PNG，不保存人设文本、模型 Key 或聊天内容。自定义图片只在本机使用。旅行纪念是叙事内容，不是游戏资产。二维码完全在本地生成。

## 开发与验证

```bash
npm install
node scripts/build-day-pack.js
node scripts/validate-pack.js
node scripts/test-default-source.mjs
npm run postcard
npm run postcard -- --no-qr
```

`VALIDATION_LOG.md` 记录真实执行结果、纠错和边界。素材来源、许可证与站位见 `assets/PROVENANCE.md`、`content/share-scenes.json` 和 `content/share-scenes-lineage.json`。

## 真实入口

- [鲸鲸小镇直播间](https://live.bilibili.com/1886949686)
- [镇民小屋](https://www.bilibili.com/toy/whale-town-pomodoro/index.html)

明知童话只是文字编织的美梦，我仍甘愿沉溺其中。

## License

代码采用 MIT。公开 Character 使用 `WhaleTown Original CC-BY-4.0`；场景为项目登记的公开 L1 素材。NPC 正式立绘按项目方授权仅用于相遇明信片。具体来源、署名和边界见 `assets/PROVENANCE.md`。
