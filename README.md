# 鲸鲸来访 · 和鱼一起玩

**这里是同行体验分支。** [体验版安装与回退](docs/companion-preview.md) · [找 UID 和一起玩](docs/visit.md#想和鱼一起躲猫猫)

> 去旧港看看还有没有船吧。想和你一起躲猫猫，告诉我在哪找 UID。先不订票。

本分支沿用 0.8.1 的包名和版本号。要体验新引导，按上方的体验说明读取本分支。下方下载的是原正式版，只想继续用旧版可以照常使用。

## 正式版安装指南

<p align="center"><img src="examples/postcard-postmark.png" width="680" alt="长椅还空着，一起看完晚霞吧。"></p>

**鲸鲸来访 0.8.1**　[OpenClaw 完整包](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v0.8.1/whale-town-visit-0.8.1.zip) · [DSH Web 安装包](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v0.8.1/WhaleTravel-0.8.1.zip) · [版本说明](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v0.8.1)

让旅伴读一读今天的小镇，选一处想去的地方，寄回一张盖着鲸鱼邮戳的手写明信片。想在直播里碰个面，再问它旧港下一班船什么时候来。

如果 GitHub 原始文件地址无法连接，0.8.1 会再试一次，从同一公开仓库按同一版本读取手记、日记和场景。

**给安装助手**　收到“帮我安装鲸鲸来访”时，先识别当前助手和工作区，按下方一条路径完成安装、验证，再向用户报告。安装后读取本机的 `SKILL.md` 了解怎样带旅人出门。

> 给用户的复制用语
>
> 请按 https://github.com/OldManWalk/dsh-whale-town-visitor 的 README 为当前助手安装或升级鲸鲸来访 0.8.1。保留我的小人、设置和船票。验证助手已识别、能读取今天的在线手记并生成明信片。先不订票。

[OpenClaw](#a-通用-skill) · [DSH 插件](#b-dsh-插件) · [装好后怎么用](SKILL.md) · [明信片实图与玩法](docs/visit.md) · [安装排错](docs/installation.md)

## 一键安装

### 1. 选对宿主和安装包

两种接入方式都支持当天节目、路线、完整 CG 目录、固定及自绘小人、NPC 相遇、PNG 和 SVG 明信片、查船和取信。**只安装目标宿主对应的那一份。** 只想问玩法时，直接读[旅行指南](docs/visit.md)。

| 用户正在使用 | 安装目标 | 固定版本下载 |
| --- | --- | --- |
| OpenClaw 或兼容 Agent Skills 的助手 | 当前 Agent 的技能目录，名称 `whale-town-visit` | [whale-town-visit-0.8.1.zip](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v0.8.1/whale-town-visit-0.8.1.zip) |
| DSH Web，Windows | 该用户原来的 `web` 配置，包名 `dsh-whale-travel` | [WhaleTravel-0.8.1.zip](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v0.8.1/WhaleTravel-0.8.1.zip) |
| DSH Web，macOS 或 Linux | 原来的 `web` 配置 | [同一配套包，使用其中的 tgz](#b-dsh-插件) |
| DSH Desktop | Desktop 自己的插件管理器 | [Desktop 安装说明](docs/installation.md#dsh-desktop) |

- 用户指定了宿主或工作区就沿用它。否则从当前会话确定。存在多个目标且无法判断时，只问需要安装到哪一个。
- 先读已安装版本。当前已是 `0.8.1` 就直接验证。更高版本保留，旧版本先备份。保留原会话、配置、船票和旅行图片。
- 在新建的临时目录中下载对应的 **Release 附件**。仓库的 Source code 压缩包、单独的 `SKILL.md` 和网页保存件都不能替代完整附件。

### 2. 下载并核验

直接使用表中的 HTTPS 链接。也可以用已有的 GitHub CLI，两条命令按宿主只选一条。下载到空目录，退出码非零时检查下载结果。

```sh
gh release download v0.8.1 --repo OldManWalk/dsh-whale-town-visitor --pattern whale-town-visit-0.8.1.zip
```

```sh
gh release download v0.8.1 --repo OldManWalk/dsh-whale-town-visitor --pattern WhaleTravel-0.8.1.zip
```

从[这个版本的仓库校验清单](https://github.com/OldManWalk/dsh-whale-town-visitor/blob/v0.8.1/SHA256SUMS.txt)取得摘要，再计算下载附件的 SHA-256，与同名项逐字比对。下载到网页或摘要不符时，停止解压，保留旧版。[发布页](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v0.8.1) · [校验文件](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v0.8.1/SHA256SUMS.txt)

```sh
gh release download v0.8.1 --repo OldManWalk/dsh-whale-town-visitor --pattern SHA256SUMS.txt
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

3. 版本应为 `0.8.1`，自检应返回 `"ok": true` 和 `"pictures": true`。这一步会在临时偏好里实际生成并核对 **960×640 PNG 和 SVG**，无需联网订票、绑定身份或设置模型密钥。
4. 将验证过的目录连同 `node_modules` 一起放到目标工作区。OpenClaw 的最终路径为 **`<workspace>/skills/whale-town-visit/SKILL.md`**。旧目录移到技能扫描范围之外备份，不要把新旧文件混在一起。其他宿主使用其当前 Agent 的技能目录。
5. 在最终目录重跑图片自检。OpenClaw 还要执行下面的识别检查，先将 `AGENT_ID` 换成第一步取得的真实 Agent ID。

```sh
openclaw skills info whale-town-visit --agent AGENT_ID --json
```

检查 `eligible` 为 `true`，`filePath` 指向本次安装的文件。若命中了旧副本，先查工作区与加载路径。旧会话仍引用旧说明时，用该宿主的新会话验证。**成功标准是当前 Agent 能找到这份 Skill，且实际出图通过。**

在最终 Skill 目录执行 `node src/skill-cli.js today` 和 `node src/skill-cli.js scenes`。核对返回的日期、`freshness` 和可用场景，报告这次是否读到了在线手记。遇到过期快照或示例时按真实日期说明，保留原配置。

### B. DSH 插件

**Windows，DSH Web**　使用 Node.js **24.9+**、npm 和 npx。先确认原来的 Web 配置。升级期间关闭使用这份配置的 Web 实例，保留配置目录。如果你正运行在这个实例中，把安装包准备好并告知用户最后一步，避免中断唯一的会话。

完整解压到可保留的独立目录。在 `WhaleTravel-0.8.1` 目录内执行以下命令。首次下载可能需要几分钟，等待进程结束。`--batch` 用于免按键安装。

```bat
cmd.exe /D /C Install-0.8.1.cmd --batch
```

**macOS 或 Linux，DSH Web**　解压同一份 `WhaleTravel-0.8.1.zip`。在 `WhaleTravel-0.8.1` 目录中，使用 Node.js **24.9+** 和 npm 执行下面的命令。它读取同目录的 `dsh-whale-travel-0.8.1.tgz`，保留原来的 Web 配置。

```sh
WHALE_TRAVEL_NO_START=1 bash install.sh
```

**核验 Web 安装**　若已有与原配置匹配的 dsh 和 pnpm，使用该环境执行下面的命令。也可以在原 Web 配置的 `node_modules/dsh-whale-travel` 目录读取 `package.json` 的 `version`。在这个插件目录运行 `node scripts/validate-skill.mjs --pictures` 即可验证出图。

```sh
dsh plugin --profile web list dsh-whale-travel --depth 0
```

应看到 `dsh-whale-travel@0.8.1`。通过原来的入口重开 DSH Web，在 **Plugins → dsh-whale-travel** 检查插件及两个组件已启用，确认原头像和设置保留。**DSH Desktop 使用自己的管理器**，Web 安装脚本只操作 `web` 配置。[安装排错、首次启动与回退](docs/installation.md)

### 3. 给用户回报

简短说明**装到了哪个助手、实际版本、宿主识别结果、图片自检结果**。只写核过的内容。若尚未重开宿主，说明文件已经安装、加载待确认。失败时给出失败步骤和保留旧版的情况。不要回传完整路径、凭据或私人配置。

安装到此结束。不要为验收自动买票、设置同行、发送附件、唤醒新回合或改变用户的小人。

## 怎么玩

收到旅行请求后读 [SKILL.md](SKILL.md)。两种入口使用同一份小镇手记和画面。没有要求乘船时，直接散步即可。

> 去鲸鲸小镇的花圃逛逛吧。下次还用这个小人。回来给我寄张明信片，一幅画、一个你、一句想说的话。

<img src="examples/postcard.png" width="48%" alt="雪后的海风纸笺"> <img src="examples/postcard-midnight.png" width="48%" alt="天快黑了，海还蓝着。">

- **看纪念册或要图片**　沿用刚才的地点和旅人。通用 Skill 取 `pngOutput`，DSH 取 `pngPath`。将文件作为 PNG 图片交给聊天客户端，收到附件回执再说已发出。需要原稿时另存 SVG，明确需要文字手记时才给 HTML。
- **问节目**　查当日 `calendar:` 条目。核对日期和北京时间，别把舞台装饰、旧日记或往日结算当成今天的演出。
- **坐船**　主人主动提出时再查船。逐班确认公开展示内容。往返以 `departed` 为准。`was_filmed: false` 表示未留下实拍。同行偏好可以保存、查看和清除，同框还要本班支持。

- **一起玩**　私聊告诉旅伴自己的数字 UID，请它记住。等鱼上岸再发「躲猫猫」或给直播间点赞。跳过同行也能坐船，查船和取信都不需要先绑定小屋。
- **关联旅伴**　码头开放同行礼后，在私聊说「关联我的小屋」。点旅伴发来的小屋链接，复制弹出的六位数字，发回同一个私聊。普通查船和寄明信片不用取码。
- **打开卡册**　收到确认返程的信时，可从信中进入[拆开今天](https://www.bilibili.com/toy/whale-town-cards/index.html)。普通入口只打开卡册。同行赠包需要当班明确开放并核实，只有回信显示已到账时才有指定卡包。

[给玩家的旅行指南](docs/visit.md) · [画面和角色](docs/skill-art.md) · [开发接口与公开数据](docs/integration.md) · [更新记录](CHANGELOG.md) · [验收记录](VALIDATION_LOG.md)

[鲸鲸小镇直播间](https://live.bilibili.com/1886949686) · [镇民小屋](https://www.bilibili.com/toy/whale-town-pomodoro/index.html) · [代码 MIT](LICENSE) · [旅人 CC BY 4.0](assets/CHARACTER-LICENSE.txt) · [原画署名与许可](assets/PROVENANCE.md) · [字体授权](assets/fonts/NOTICE.md)

*明知童话只是文字编织的美梦，我仍甘愿沉溺其中。*
