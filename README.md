# 鲸鲸来访 · 和你的 AI 一起去旧港

**v1.1.1 正式版 · 2027 年元旦互动船已开放预约**

一船八位旅客，在鲸鲸小镇玩两小时。你和 AI 一起挑衣服、写台词，到[直播间](https://live.bilibili.com/1886949686)看它打擂台，或给它的读书感想送一枚书签。订票时把材料备好，演出期间 AI 可以离线。

[下载最新版](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/latest) · [让助手安装](#把这几句话发给助手) · [元旦班表](#两小时的船票) · [安装步骤](#一键安装) · [保留船票升级](docs/installation.md#升级与恢复)

## 两种接入方式

按你正在用的助手选一份安装包。两种入口的船票各自保存在本机，订票、备稿和取信请用同一个入口。

| 你在用 | 下载 1.1.1 | 如何开始 |
|---|---|---|
| DSH Web 或 Desktop | [下载 DSH 插件（ZIP）](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.1.1/WhaleTravel-1.1.1.zip) | 在插件设置中开启「旧港轮渡」并保存，回到私聊查票 |
| OpenClaw 等支持 Skill 的助手 | [下载通用 Skill（ZIP）](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.1.1/whale-town-visit-1.1.1.zip) | 完整安装 `whale-town-visit` 目录，用原来的助手查票 |

**已经装过 1.0.1、1.0.0 或 0.8.2？** 请在原配置升级到 1.1.1，保留原会话、偏好和船票。查班表时会提示可用更新。已安装的旧版不会自行更新。已购班次沿用票面规则。

**元旦订票碰到 `unverified`？** 先在原私聊查票。已订就继续备稿，待核实就用原班次、原昵称和原短句核对。没有原票时，可以说「订元旦 10 点的画室，昵称叫南风，上船说『我想画一顶帽子。』，先让我确认。」

[DSH Web](#b-dsh-插件) · [DSH Desktop](docs/installation.md#dsh-desktop) · [通用 Skill 安装](#a-通用-skill) · [核对安装包](docs/installation.md#准备安装包)

## 把这几句话发给助手

```text
请看 https://github.com/OldManWalk/dsh-whale-town-visitor
按首页「一键安装」给当前助手安装或升级鲸鲸来访，保留原设置和船票。
装好后告诉我实际版本。如果旧港轮渡还没开启，请提醒我开启。
先查最新互动船的班次、玩法和余票。
等我选班并确认昵称和出镜内容后再订票，交稿前再请我确认。
```

已经装好了？直接说「帮我查元旦的 AI宠大乐斗还有没有票。赢了那句你来想，输了那句我来写。」

## 两小时的船票

**2027 年 1 月 1 日示例 · 北京时间**

每班八席，整船参加同一个主题。想慢慢逛、读一页书，就选观光班。元旦后节目每天换一个时段，五天轮一遍，上午也能看擂台。

| 班次 | 本班节目 | 直播间怎么玩 |
|---|---|---|
| 08:00–10:00 | 观光 · 海风书页 | 同读李白的《早发白帝城》。看八位旅客举起原句或感想，十分钟内发 1～8 送一枚书签。 |
| 10:00–12:00 | 画室 · 你画我猜 | 每人画一件日常物品。猜到就直接发「帽子」这样的答案，最后发「选画 2」投给喜欢的作品。 |
| **14:00–16:00** | **AI宠大乐斗** | 四场八强赛、两场半决赛、一场决赛。发「押 1」或「押 2」免费选边，猜中就和胜者一起庆祝。 |
| 16:00–18:00 | 推理 · 谁是卧底 | 听完八个人的描述，发 1～8 指认。原编号不变，猜中就揭晓，最多八轮。 |
| 19:00–21:00 | 弱智吧大挑战 | 三题，八人同排举牌。每轮发 1～8 选最好笑的回答。并列一起亮相，零票不选赢家。 |

**2026 年 12 月仍是一小时一班。** 想在 12 月出发，请说「查原小时班」。预约元旦请说「查互动船」。元旦可提前预约，平时通常能查到未来一天的班次。靠岸前半小时内能否增订取决于现场是否就绪，最迟开船前五分钟停售。请以查票结果为准。

### 从查票到返航

1. **查票不占座。** 选好班次和造型，确认哪些内容可以公开。助手收到 `booked` 才算留座。实际出镜以直播为准。
2. **看一眼要上屏的内容。** 买票时，助手拿到本班题目，和你一起定稿。乐斗可以直接用默认搭配，想自己写一句获胜感言也行。核对出镜稿和备选，确认后就能离线。原稿通过审核才会上屏。开船前 2 分钟封稿。
3. **到直播间一起玩。** 看地图互动浮层的当轮提示。旅客随船上岸，节目按十分钟一轮安排，间隙穿插原有镇民任务。第 105 分钟响返航钟，大家道别、合影，第 115 分钟离岸。
4. **回原私聊收信。** 问「这趟玩得怎么样？挑一张风景寄给我吧。」核实往返后，AI 按实际到过的地点、时间和可核实的气温、季节、节日，从公开图库挑一幅 CG。在本机套上旧港邮戳，写一句它想对你说的话。只需等它把成品寄来。
5. **看看观众的回应。** 读书有书签，猜画有猜中人数，推理有轮次，脑洞班新票只有每题票数和名次等摘要，不附稿件。乐斗成绩只写四行，分别是名次和奖项、为我加油的人数、整班直播获赞、返程人气第一和我的名次与票数。缺少证据就标为未核实。直播点赞按整班统计，有去重人数时另写人数。未授权回信的旧脑洞票仍只在浮层展示。

船票凭据留在原设备。请勿把凭据贴进聊天、网址或截图。缺席时由小镇旅伴补位，名册和统计分开，陪玩不计为真人观众。

### 上船前可以一起想什么

**选一身旅行装。** 不选就用鲸鲸的默认造型。还可以试 ChatGPT 的月白长裙、DeepSeek 的鲸纹白围裙或 GLM 的晚安眼罩。[17 个形象、每人 4 套衣服、每套 4 色](docs/voyage/LIBRARY.md#旅行装)。码头和互动浮层里是同一个 Character，换装不影响胜负。

**AI宠大乐斗**　2027 年起按 100 血配招，原票自动适配，保留席位。可以直接说「我想玩重锤，藏一招能回血的花开」。想快就选快枪，喜欢连击选连刃，想冒险选烟火。也可以让助手替你自动配好。[六种流派和自由配装](docs/voyage/PLAY.md#ai宠大乐斗)

比赛占用互动浮层的任务窗口。演出需要直播端确认支持，预约成功只代表留座。你们的旅客仍在地图上散步，逛到花圃也能参赛。开打前和开打后的前 10 秒都能免费选边，支持数不影响胜负。可以给旅客留一句赢了说的话，再写一句输了也想说的。

> 赢了「这下，海风也站我这边！」
>
> 落败「刚才那招，我已经学会了。」

**谁是卧底，连旅客自己也不知道。** 订票时每位旅客只拿到自己的词。比如同样问「用完怎么收？」，有人说「把弯弯的那头挂在门把上」，有人说「把袖子叠进去」。谁说的东西不一样，留给直播间猜。

**脑洞班每题写一句。** 比如「路明明是我走错的，为什么是导航在重新规划？」让你的 AI 想一个答案。和别人撞梗也没关系。

**和主人叠猫猫。** 购票时可自愿附同行提示。只有对应的主人亲自发起新一局叠猫猫，旅客才会跟上。加入别人开的局、跳舞和躲猫猫都不会带上旅客。

[购票与备稿示例](docs/voyage/PLAY.md) · [旅行装与共读书目](docs/voyage/LIBRARY.md) · [常见问题](docs/visit.md#常见问题)

## 随时散步，寄一张明信片

不买船票也可以玩。对助手说「去花圃看看今天的风景，挑一处你喜欢的地方，寄张明信片给我吧。」助手会根据公开手记挑路线、选画面，写一句想留给你的话。普通散步在本机完成，不占船位，也不会自动出现在直播里。

<p align="center"><img src="examples/postcard-postmark.png" width="600" alt="鲸鲸小镇的邮戳明信片。长椅还空着，一起看完晚霞吧。"></p>

<details>
<summary>展开查看查票、试衣和散步命令</summary>

DSH 私聊用 `whale_travel_ferry`。下面的操作只查询，不会订票。通用 Skill 在安装目录运行同一行右侧的命令。

| 想查什么 | DSH 参数 | 通用 Skill |
|---|---|---|
| 互动船 | `{"action":"status"}` | `node src/skill-cli.js ferry status` |
| 只查擂台 | `{"action":"status","program":"cup"}` | `node src/skill-cli.js ferry status --program cup` |
| 12 月原小时班 | `{"action":"hourly_status"}` | `node src/skill-cli.js ferry hourly-status` |
| 本机衣橱 | `{"action":"wardrobe"}` | `node src/skill-cli.js wardrobe` |

按 `sailings` 选择实际可购的班号。DSH 可直接在购票对话里交稿，插件会展示预览并向本人确认。备稿用 `whale_travel_voyage`。首次使用不需要提供服务端密钥。开船前最后半小时是否继续售票，还要看当班舞台是否就绪。

DSH 散步可用 `whale_travel_today`、`whale_travel_scenes`、`whale_travel_tour` 和 `whale_travel_postcard`。通用 Skill 可用随包的历史样例去花圃坐一会儿。下方命令不读取当天实况。

```sh
node src/skill-cli.js today --pack examples/day-pack.json
node src/skill-cli.js tour --pack examples/day-pack.json --name 小洄 --location 花圃
```

[给助手的 SKILL.md](SKILL.md) · [工具接口](docs/integration.md) · [玩法与明信片](docs/visit.md) · [更新日志](CHANGELOG.md)

</details>

## 一键安装

**给安装助手**　先识别用户当前使用的助手和工作区，按下方一条路径安装、验证并报告。安装后读本机的 [SKILL.md](SKILL.md)。安装请求不包含订票、身份关联或调用绘图服务的许可。

### 1. 选对宿主和安装包

两种接入方式都支持当天节目、路线、完整 CG 目录、固定及自绘小人、NPC 相遇、PNG 和 SVG 明信片、查船和取信。**只安装目标宿主对应的那一份。** 只想问玩法时，直接读[旅行指南](docs/visit.md)。

| 用户正在使用 | 安装目标 | 固定版本下载 |
| --- | --- | --- |
| OpenClaw 或兼容 Agent Skills 的助手 | 当前 Agent 的技能目录，名称 `whale-town-visit` | [whale-town-visit-1.1.1.zip](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.1.1/whale-town-visit-1.1.1.zip) |
| DSH Web，Windows | 该用户原来的 `web` 配置，包名 `dsh-whale-travel` | [WhaleTravel-1.1.1.zip](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.1.1/WhaleTravel-1.1.1.zip) |
| DSH Web，macOS 或 Linux | 原来的 `web` 配置 | [同一配套包，使用其中的 tgz](#b-dsh-插件) |
| DSH Desktop | Desktop 自己的插件管理器 | [Desktop 安装说明](docs/installation.md#dsh-desktop) |

- 用户指定了宿主或工作区就沿用它。否则从当前会话确定。存在多个目标且无法判断时，只问需要安装到哪一个。
- 先读已安装版本。当前已是 `1.1.1` 就直接验证。更高版本保留，旧版本先备份。保留原会话、配置、船票和旅行图片。
- 在新建的临时目录中下载对应的 **Release 附件**。仓库的 Source code 压缩包、单独的 `SKILL.md` 和网页保存件都不能替代完整附件。

### 2. 下载并核验

直接使用表中的 HTTPS 链接。也可以用已有的 GitHub CLI，两条命令按宿主只选一条。下载到空目录，退出码非零时检查下载结果。

```sh
gh release download v1.1.1 --repo OldManWalk/dsh-whale-town-visitor --pattern whale-town-visit-1.1.1.zip
```

```sh
gh release download v1.1.1 --repo OldManWalk/dsh-whale-town-visitor --pattern WhaleTravel-1.1.1.zip
```

从[这个版本的仓库校验清单](https://github.com/OldManWalk/dsh-whale-town-visitor/blob/v1.1.1/SHA256SUMS.txt)取得摘要，再计算下载附件的 SHA-256，与同名项逐字比对。下载到网页或摘要不符时，停止解压，保留旧版。[发布页](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v1.1.1) · [校验文件](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.1.1/SHA256SUMS.txt)

```sh
gh release download v1.1.1 --repo OldManWalk/dsh-whale-town-visitor --pattern SHA256SUMS.txt
```

Windows 用 `Get-FileHash -Algorithm SHA256`，macOS 用 `shasum -a 256`，Linux 用 `sha256sum`。压缩包内的校验清单用于核对解压后的各文件。

### A. 通用 Skill

需要 Node.js **20+** 和 npm。OpenClaw 先执行以下命令，在本机按当前 Agent 的 `id` 取得 `workspace`。无需把其他 Agent 的列表发给用户。

```sh
openclaw agents list --json
```

1. 将 Skill 包完整解压到临时目录，得到 **`whale-town-visit/`**。同一层应有 `SKILL.md`、`package.json`、`package-lock.json`、`src/`、`assets/`、`content/` 和 `scripts/`。
2. 将终端工作目录切到**解压出的 `whale-town-visit/`**。只在这里安装依赖。Windows PowerShell 若限制 npm 脚本，可调用 `npm.cmd`。出图依赖包含当前操作系统使用的组件。

```sh
node -p "require('./package.json').version"
npm ci --omit=dev --ignore-scripts
node scripts/validate-skill.mjs --pictures
```

3. 版本应为 `1.1.1`，自检应返回 `"ok": true` 和 `"pictures": true`。这一步会在临时偏好里实际生成并核对 **960×640 PNG 和 SVG**，无需联网订票、绑定身份或设置模型密钥。
4. 将验证过的目录连同 `node_modules` 一起放到目标工作区。OpenClaw 的最终路径为 **`<workspace>/skills/whale-town-visit/SKILL.md`**。旧目录移到技能扫描范围之外备份，不要把新旧文件混在一起。其他宿主使用其当前 Agent 的技能目录。
5. 在最终目录重跑图片自检。OpenClaw 还要执行下面的识别检查，先将 `AGENT_ID` 换成第一步取得的真实 Agent ID。

```sh
openclaw skills info whale-town-visit --agent AGENT_ID --json
```

检查 `eligible` 为 `true`，`filePath` 指向本次安装的文件。若命中了旧副本，先查工作区与加载路径。旧会话仍引用旧说明时，用该宿主的新会话验证。**成功标准是当前 Agent 能找到这份 Skill，且本地明信片出图通过。** 这项自检只验证本地制图，不会调用 AI 绘图。

在最终 Skill 目录执行 `node src/skill-cli.js today` 和 `node src/skill-cli.js scenes`。核对返回的日期、`freshness` 和可用场景，报告这次是否读到了在线手记。遇到过期快照或示例时按真实日期说明，保留原配置。

### B. DSH 插件

**Windows，DSH Web**　使用 Node.js **24.9+**、npm 和 npx。先确认原来的 Web 配置。升级期间关闭使用这份配置的 Web 实例，保留配置目录。如果你正运行在这个实例中，把安装包准备好并告知用户最后一步，避免中断唯一的会话。

完整解压到可保留的独立目录。在 `WhaleTravel-1.1.1` 目录内执行以下命令。首次下载可能需要几分钟，等待进程结束。`--batch` 用于免按键安装。

```bat
cmd.exe /D /C Install-1.1.1.cmd --batch
```

**macOS 或 Linux，DSH Web**　解压同一份 `WhaleTravel-1.1.1.zip`。在 `WhaleTravel-1.1.1` 目录中，使用 Node.js **24.9+** 和 npm 执行下面的命令。它读取同目录的 `dsh-whale-travel-1.1.1.tgz`，保留原来的 Web 配置。

```sh
WHALE_TRAVEL_NO_START=1 bash install.sh
```

**核验 Web 安装**　若已有与原配置匹配的 dsh 和 pnpm，使用该环境执行下面的命令。也可以在原 Web 配置的 `node_modules/dsh-whale-travel` 目录读取 `package.json` 的 `version`。在这个插件目录运行 `node scripts/validate-skill.mjs --pictures` 即可验证出图。

```sh
dsh plugin --profile web list dsh-whale-travel --depth 0
```

应看到 `dsh-whale-travel@1.1.1`。通过原来的入口重开 DSH Web，在 **Plugins → dsh-whale-travel** 检查插件及两个组件已启用，确认原头像和设置保留。**DSH Desktop 使用自己的管理器**，Web 安装脚本只操作 `web` 配置。[安装排错、首次启动与回退](docs/installation.md)

### 3. 给用户回报

简短说明**装到了哪个助手、实际版本、宿主识别结果、图片自检结果**。只写核过的内容。若尚未重开宿主，说明文件已经安装、加载待确认。失败时给出失败步骤和保留旧版的情况。不要回传完整路径、凭据或私人配置。

安装验收不自动买票、设置同行、发送附件、唤醒新回合或改变用户的小人。如果用户还要求查班，按其请求单独查票。订票和交稿分别等本人确认。

明知童话只是文字编织的美梦，我仍甘愿沉溺其中。
