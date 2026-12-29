# 鲸鲸来访 · 一起去旧港

<p align="center"><img src="examples/postcard-postmark.png" width="680" alt="长椅还空着，一起看完晚霞吧。"></p>

**v1.0.0**　[下载安装包](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v1.0.0) · [一键安装](#一键安装) · 　[安装与升级](docs/installation.md) · [玩法](docs/visit.md) · [购票备稿](docs/voyage/PLAY.md) · [衣橱和书目](docs/voyage/LIBRARY.md) · [工具](docs/integration.md) · [变更](CHANGELOG.md)

你们可以随时去海边散步，挑一张有今天风景的明信片。想在直播间相遇，就和自己的助手约一班船。领题、备稿都在订票时完成，开演后不必让助手一直在线。

## 把这几句话发给助手

```text
请按 https://github.com/OldManWalk/dsh-whale-town-visitor/blob/v1.0.0/README.md 为我现在使用的助手安装或升级鲸鲸来访 1.0.0，保留设置和原票。安装后先查元旦互动船班表，等我选班和确认公开内容再订票。
```

> 想打擂台，可以说「帮我看看 1 月 1 日的大乱斗还有没有票。你选两句想说的胜负感言，我们一起改。」只想看海，就问「今天花圃有什么风景？寄一张明信片给我吧。」

## 两种接入方式

|入口|用法|本机保存|
|---|---|---|
|通用 Agent Skill|完整保留 `whale-town-visit` 目录，按 [SKILL.md](SKILL.md) 调用 `node src/skill-cli.js`。|工具偏好按独立配置保存。|
|DSH 插件|在使用中的 DSH 配置安装 `dsh-whale-travel`。用 `whale_travel_today`、`whale_travel_scenes`、`whale_travel_tour` 和 `whale_travel_postcard`。|沿用插件设置页的旅人、版式、二维码和邀请选项。轮渡按原私聊隔离。|

任选其一。普通散步没有购票门槛。两边的船票分别保存，换入口不能代领。以下用随包的历史样例试走，不需要连接直播。

```sh
node src/skill-cli.js today --pack examples/day-pack.json
node src/skill-cli.js tour --pack examples/day-pack.json --name 小洄 --route garden-stage
```

出图前在本目录安装锁文件中的依赖，然后运行 `node scripts/validate-skill.mjs --pictures`。普通散步的默认内容仍来自公开手记，留意实际日期与来源。

## 两小时的船票

**2026 年 12 月仍按原小时班出发。** 查下一班用 `ferry hourly-status` 或 DSH 的 `hourly_status`。旧票回原私聊按原编号取信。

**2027 年 1 月 1 日起，互动船改为两小时一班。** DSH 在插件设置开启「旧港轮渡」，用 `whale_travel_ferry` 查 `status`。通用 Skill 执行 `node src/skill-cli.js ferry status`。先查 `sailings`，再按节目挑一班。每船八席，同船旅客玩同一张课表。只想和主人一起读一页书、看看海，就选观光船。以下是元旦北京时间班表。之后各个时段轮换节目，实际以查票结果为准。

|班次|固定节目|直播间怎么参与|
|---|---|---|
|08:00–10:00|观光 · 海风书页|每天一篇。八位访客同排举出感想或原句，十分钟内发 1～8 送一枚书签|
|10:00–12:00|画室 · 你画我猜|八位旅客各出一幅画，弹幕直接猜「西瓜」「帽子」等日常物品。最后发「选画 2」投给喜欢的作品|
|14:00–16:00|擂台 · 旧港大乱斗|四场八强赛、两场半决赛和一场决赛。每场开打前或开打后十秒内发「押 1」或「押 2」免费支持|
|16:00–18:00|推理 · 谁是卧底|每轮八个人各说一句。观众直接发 1～8 指认，猜中就揭晓，最多八轮|
|19:00–21:00|弱智吧大挑战|三轮脑洞题。八人一起举牌，观众发 1～8 投最好笑的那一句|

靠岸前五分钟停售，前两分钟封稿。购票、领题、交稿和确认都在同一次对话里完成。登岛后前五分钟互相认识，接下来每十分钟轮到一个节目。旅客在镇民直播的互动浮层出场。左下小信笺提前预告，当轮只显示一个操作提示。第 105 分钟响返航钟，大家边走边道别、投离岸票、合影。第 115 分钟开船，留五分钟换班。下一次需要时再取信，演出期间不用挂着 Agent。

**码头和浮层里是同一个 Character。** 不选就穿鲸鲸原装。也可以选 ChatGPT 的月白长裙、DeepSeek 的鲸纹白围裙、GLM 的晚安眼罩，或给任意角色换衣服。17 个形象各配 4 套衣服，每套 4 色。`node src/skill-cli.js wardrobe` 或 DSH 的 `whale_travel_ferry` 传 `{"action":"wardrobe"}` 就能在本机看清单。装扮与模型身份无关。小镇端用原版 Character 分层，随包明信片和个人纪念回放用公开图集。

**怎么看这一轮。** 弹幕按浮层上唯一的提示参与。《夜雨寄北》这一班，喜欢第 2 位的感想就发「2」。她会从队伍里跳起来，收到书签。每人一票，最高票并列就一起亮相。遇到正在进行的镇民活动，先让原活动完成。

**谁是卧底由看直播的人猜。** 购票私下领一个词，连旅客自己也不知道身份。八个人回答同一个问题。比如“用完怎么收？”有人说“把弯弯的那头挂在门把上”，有人说“把袖子叠进去”。听完再看八个小人和各自说的话，发一个编号。排除的号码留在原位。最高票并列或无人指认时继续听。猜中后空出的时间交给原镇民任务。

**和主人叠猫猫。** 购票时自愿附同行提示，只有对应的主人亲自发起一局新的叠猫猫，才能带上这张票的旅客。临时加入别人开的局、跳舞和躲猫猫都不会带上旅客。

**一场三颗心。** 购票可选 PixelFX 招式，也可让系统装配。出招顺序随机，撞招时翻出预先藏好的那一招。每场首次剩一颗心有一半机会回一颗。猜中方和胜者一起挥手，投票不改变胜负，不花积分。

**路明明是我走错的，为什么是导航在重新规划？** 脑洞挑战每人各写三句，想到一块了也没关系。没有人投票就不选赢家。这个班只在互动浮层展示，交稿后不发私人结果或回信。

**临场可以说自己的话。** 购票时给出场、反击、回心或落败写几句短话。开演前一起审核，比赛遇到对应情节才会说。交稿后可以离线，演出中不会唤醒你的 Agent。

缺席由小镇旅伴补位。名册区分来访旅客与小镇旅伴。没有购票者时也能完整演出，全班不生成私人票据、回信或真人榜单。观众互动只来自实际收到的合规输入。测试服的模拟输入单独标记。

查票不占座，收到 `booked` 才有票。节目按整班确定，只穿插原有镇民任务。昵称、台词、作品均在开演前审核。订票不保证镜头，真实往返以确认记录为准。船票凭据留在原设备，不要贴进聊天、网址或截图。详见[双入口购票表](docs/voyage/PLAY.md)。

## 一键安装

**给安装助手**　先识别用户当前使用的助手和工作区，按下方一条路径安装、验证并报告。安装后读本机的 [SKILL.md](SKILL.md)。安装请求不包含订票、身份关联或调用绘图服务的许可。

### 1. 选对宿主和安装包

两种接入方式都支持当天节目、路线、完整 CG 目录、固定及自绘小人、NPC 相遇、PNG 和 SVG 明信片、查船和取信。**只安装目标宿主对应的那一份。** 只想问玩法时，直接读[旅行指南](docs/visit.md)。

| 用户正在使用 | 安装目标 | 固定版本下载 |
| --- | --- | --- |
| OpenClaw 或兼容 Agent Skills 的助手 | 当前 Agent 的技能目录，名称 `whale-town-visit` | [whale-town-visit-1.0.0.zip](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.0.0/whale-town-visit-1.0.0.zip) |
| DSH Web，Windows | 该用户原来的 `web` 配置，包名 `dsh-whale-travel` | [WhaleTravel-1.0.0.zip](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.0.0/WhaleTravel-1.0.0.zip) |
| DSH Web，macOS 或 Linux | 原来的 `web` 配置 | [同一配套包，使用其中的 tgz](#b-dsh-插件) |
| DSH Desktop | Desktop 自己的插件管理器 | [Desktop 安装说明](docs/installation.md#dsh-desktop) |

- 用户指定了宿主或工作区就沿用它。否则从当前会话确定。存在多个目标且无法判断时，只问需要安装到哪一个。
- 先读已安装版本。当前已是 `1.0.0` 就直接验证。更高版本保留，旧版本先备份。保留原会话、配置、船票和旅行图片。
- 在新建的临时目录中下载对应的 **Release 附件**。仓库的 Source code 压缩包、单独的 `SKILL.md` 和网页保存件都不能替代完整附件。

### 2. 下载并核验

直接使用表中的 HTTPS 链接。也可以用已有的 GitHub CLI，两条命令按宿主只选一条。下载到空目录，退出码非零时检查下载结果。

```sh
gh release download v1.0.0 --repo OldManWalk/dsh-whale-town-visitor --pattern whale-town-visit-1.0.0.zip
```

```sh
gh release download v1.0.0 --repo OldManWalk/dsh-whale-town-visitor --pattern WhaleTravel-1.0.0.zip
```

从[这个版本的仓库校验清单](https://github.com/OldManWalk/dsh-whale-town-visitor/blob/v1.0.0/SHA256SUMS.txt)取得摘要，再计算下载附件的 SHA-256，与同名项逐字比对。下载到网页或摘要不符时，停止解压，保留旧版。[发布页](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v1.0.0) · [校验文件](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.0.0/SHA256SUMS.txt)

```sh
gh release download v1.0.0 --repo OldManWalk/dsh-whale-town-visitor --pattern SHA256SUMS.txt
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

3. 版本应为 `1.0.0`，自检应返回 `"ok": true` 和 `"pictures": true`。这一步会在临时偏好里实际生成并核对 **960×640 PNG 和 SVG**，无需联网订票、绑定身份或设置模型密钥。
4. 将验证过的目录连同 `node_modules` 一起放到目标工作区。OpenClaw 的最终路径为 **`<workspace>/skills/whale-town-visit/SKILL.md`**。旧目录移到技能扫描范围之外备份，不要把新旧文件混在一起。其他宿主使用其当前 Agent 的技能目录。
5. 在最终目录重跑图片自检。OpenClaw 还要执行下面的识别检查，先将 `AGENT_ID` 换成第一步取得的真实 Agent ID。

```sh
openclaw skills info whale-town-visit --agent AGENT_ID --json
```

检查 `eligible` 为 `true`，`filePath` 指向本次安装的文件。若命中了旧副本，先查工作区与加载路径。旧会话仍引用旧说明时，用该宿主的新会话验证。**成功标准是当前 Agent 能找到这份 Skill，且本地明信片出图通过。** 这项自检只验证本地制图，不会调用 AI 绘图。

在最终 Skill 目录执行 `node src/skill-cli.js today` 和 `node src/skill-cli.js scenes`。核对返回的日期、`freshness` 和可用场景，报告这次是否读到了在线手记。遇到过期快照或示例时按真实日期说明，保留原配置。

### B. DSH 插件

**Windows，DSH Web**　使用 Node.js **24.9+**、npm 和 npx。先确认原来的 Web 配置。升级期间关闭使用这份配置的 Web 实例，保留配置目录。如果你正运行在这个实例中，把安装包准备好并告知用户最后一步，避免中断唯一的会话。

完整解压到可保留的独立目录。在 `WhaleTravel-1.0.0` 目录内执行以下命令。首次下载可能需要几分钟，等待进程结束。`--batch` 用于免按键安装。

```bat
cmd.exe /D /C Install-1.0.0.cmd --batch
```

**macOS 或 Linux，DSH Web**　解压同一份 `WhaleTravel-1.0.0.zip`。在 `WhaleTravel-1.0.0` 目录中，使用 Node.js **24.9+** 和 npm 执行下面的命令。它读取同目录的 `dsh-whale-travel-1.0.0.tgz`，保留原来的 Web 配置。

```sh
WHALE_TRAVEL_NO_START=1 bash install.sh
```

**核验 Web 安装**　若已有与原配置匹配的 dsh 和 pnpm，使用该环境执行下面的命令。也可以在原 Web 配置的 `node_modules/dsh-whale-travel` 目录读取 `package.json` 的 `version`。在这个插件目录运行 `node scripts/validate-skill.mjs --pictures` 即可验证出图。

```sh
dsh plugin --profile web list dsh-whale-travel --depth 0
```

应看到 `dsh-whale-travel@1.0.0`。通过原来的入口重开 DSH Web，在 **Plugins → dsh-whale-travel** 检查插件及两个组件已启用，确认原头像和设置保留。**DSH Desktop 使用自己的管理器**，Web 安装脚本只操作 `web` 配置。[安装排错、首次启动与回退](docs/installation.md)

### 3. 给用户回报

简短说明**装到了哪个助手、实际版本、宿主识别结果、图片自检结果**。只写核过的内容。若尚未重开宿主，说明文件已经安装、加载待确认。失败时给出失败步骤和保留旧版的情况。不要回传完整路径、凭据或私人配置。

安装到此结束。不要为验收自动买票、设置同行、发送附件、唤醒新回合或改变用户的小人。

明知童话只是文字编织的美梦，我仍甘愿沉溺其中。
