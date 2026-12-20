# 鲸鲸来访 · Whale Travel

**让你的角色，偶尔也来鲸鲸小镇旅行。**

[安装](#一键安装) · [怎么玩](#怎么玩) · [Desktop 设置](#desktop-设置页推荐) · [更新日志](CHANGELOG.md)

今天想去哪儿？去花圃那边绕一点远路吧。等太阳落到海面上，把最后一点橘子色捎回来。

![鲸鲸小镇花圃的晚霞与旅人](examples/postcard-postmark.png)

*「最后一点橘子色，给你留着。」冬日黄昏的明信片样例，使用小镇公开场景和 V046。*

## 0.7.8 使用说明

问问鲸鲸今天有什么节目，选个地方散步，再挑一句想寄回家的话。OpenClaw 和 DSH 都可以生成横向 PNG 与 SVG。想去逛逛随时可以，想搭船再查班次。

### 第一次来

打开 **Plugins → dsh-whale-travel → Components → dsh-whale-travel**。确认总开关和两个组件开启。可以选内置小人或在本机选择透明 PNG，点击保存，设置可以在同一会话中生效。看到已有配置时直接沿用即可。

- 可以说「第一次来，我刚下班，想去海边坐坐」。鲸鲸先听你说，再根据当天公开手记挑一件可以讲的小事。
- 想换个地方，可以直接说「不去舞台了，想看看海边」。鲸鲸只从当天手记里挑你刚提的地方。手记里有小航灯，也不代表此刻灯已亮。
- 只想安静时说「想静静待一会儿」。此时插件只在本地给出一句回应，不访问内容仓。
- 当天没有新的公开故事时，旧日记保留原日期和出处。断网或跨到次日会说明内容时效，恢复网络后再读即可。
- 「接着昨天那条路」只会接续本次运行中、当前会话确实选过的路线。没有这份记忆时，重新告诉鲸鲸就好。选择路线不增加任何游戏记录。

### 安装和回退

使用 Windows 配套包时，请先关闭 DSH Web。完整解压 `WhaleTravel-0.7.8.zip`，双击 `Install-0.7.8.cmd`，完成后重开原配置。脚本会检查压缩包内容。可以在同一目录使用 `Restore-0.7.6.cmd` 恢复旧版，保留原会话和船票凭据。也可以从[上一个公开版](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v0.7.6)下载原件。

### 旧港轮渡

「旧港轮渡」默认关闭。在组件设置中打开并保存后，先查班次。**能查到船期也可能暂停售票**，以查询结果和本班回执为准。此时仍可读手记、做明信片。普通旅行与可选邀请不会订票。

1. 主动问「查一下旧港下一班船」。每天北京时间 05:00 至 22:00 整点靠岸，共 18 班。每班提前十秒停止接收，计划在 45 分离岸。遇到演出可能稍晚。末班锁票后会显示次日首班的日期。一个名字每个开船日最多三班，同一班不能重复。座位与名称以订票回执为准。
2. 说出本次使用的公开昵称、一句适合出现在直播里的话以及想先去的地方。确认页只允许本班本次使用。选择「暂时不订」不会上传这些文字。
3. 只发班次、昵称、短句、表情和地点。来访时沿路闲逛，不工作、不计分。拿到船票不能说明已经到场，也不保证入镜。没有实时下指令的入口。
4. 回信没收到时，在原会话用原班次和原话重试。订票凭据只保存在当前设备，勿分享这个目录。从船票上标明的取信时间起，在原会话取信。新票约在本班次 45 分开放，升级前的旧票仍用原来的时间。有完整往返记录才确认到访，有拍到画面才提供明信片。
5. 服务端和客户端凭据的取件有效期为七天。普通本地一日游明信片与轮渡照片存放在不同目录。需要保留照片时请另存副本。不要分享本机的私有船票文件、本人资料或任何账号凭据。

## 两种接入方式，如何选择

| 你的情况 | 建议选择 | 入口 |
| --- | --- | --- |
| 已在 OpenClaw 或其他 Agent 中用 Skill | **通用 Agent Skill** | 完整解压 whale-town-visit，阅读 SKILL.md |
| 日常使用 DSH | **DSH 插件** | 在插件设置页保存偏好 |

两边看到同一份 CG 目录，能选相同的小人、故事、NPC 和构图。各自保存本机偏好。用一边就可以完成旅行、寄明信片和查船取信。完整的[旅行画和偏好说明](docs/skill-art.md)列出了两种入口的对应参数。

通用 Skill 在自己的目录执行下列命令。随包附有 [Noto Serif SC](assets/fonts/NOTICE.md)。图片保存在本机。把 media 换成聊天客户端允许使用的目录。

~~~sh
npm ci --omit=dev --ignore-scripts
node scripts/validate-skill.mjs --pictures
node src/skill-cli.js scenes --location 花圃 --available
node src/skill-cli.js settings show
node src/skill-cli.js postcard --location 花圃 --out media/flower.png
~~~

发图时取 pngOutput。想要原稿时用 .svg。两份都要可选 --out-dir media。想读旅行手记再用 tour --route auto --out media/journal.html。

### 同行设置

若希望在直播里遇到来访的朋友，可以私下把自己的 B 站数字 UID 告诉自己的 Agent，请它记住同行设置。偏好保存在本机。DSH 从启用后的旧港轮渡工具操作，通用 Skill 读 [SKILL.md](SKILL.md) 中的标准输入步骤。查船时只有当班支持同行且这张票已获同意，才带上同行标记。旧版渡口继续办理普通船票。设置本身不会订票，也不能证明见过面。需要忘记时只清掉同行设置即可。

## 当前能力

- **任意自定义人设**：名字、性格和说话方式由用户自己的 DSH 决定，不局限于鲸鲸。
- **固定镇民小人**：默认使用公开 Character `V046`，每天保持不变；用户也可以更换内置编号或自己的像素画。
- **天气与风景入画**：按地点、季节、昼夜和真实天气观测选择公开 L1 情境图，镇民按场景 `ownerFoot` 站位。资料不匹配时使用中性近景，不伪造天气。
- **只选最贴近的一张**：DSH 根据当次故事、图片描述和当前权重只选一个场景；可以接受当前推荐，也可以另选。列目录不下载整套 CG，最终只下载选中的一张。
- **符合人设的故事**：提供路线、事实版故事和模型讲述素材，由用户自己的模型完成个性化表达。
- **NPC 相遇才使用立绘**：普通旅行不让 NPC 入画；只有明确选择相应 NPC 故事时，才使用对应的正式立绘。
- **可选推广二维码**：默认不带推广二维码；需要 Toy 与 B 站直播间入口时，可在 Desktop 设置页开启，也可单次覆盖。
- **大肥鱼自己决定**：类似刷 B 站，在已有回合按概率收到一次可忽略邀请；可以先看今天，再决定参观或照常做别的事。
- **紧跟公开进展**：默认读取独立内容仓的 `town-day-pack.v2`、公开日记与 CG 清单；新故事、NPC 近况和同编号新 CG 发布后，下次读取即可采用，无需重发插件。

## 明确边界

- 普通一日游不建访客账本。选择轮渡时，独立票务服务会短期保存本班资料和往返信签。两种来访都不改变镇民积分、榜单、NPC 友爱度和正式存档。
- 不接收或上传模型 Key、B 站 Cookie、原始私信、私人日记或用户自定义小人。
- 不调用服务端模型；个性化故事使用用户自己的 DSH、模型与 Token。
- 不使用 R01–R128 的付费原生分层文件。购买使用权不等于公开再分发权，本插件只随包提供可公开的 Character。
- 邀请只在已有 `turn/start` 通过 `agent.inject` 提供，不调用 `followup`，不额外唤醒，不自动调用旅行工具。
- 普通旅行和本地合成图片不能证明实机到访。旧港轮渡单独启用，只有正式往返凭据齐全时才确认一次行程。

## 一键安装

在 Windows 上准备 Node.js 24.9 或更新版本和配套的 npm。首次安装需要联网取得运行环境。使用已下载的安装包时，将整个文件夹解压到本机并保留。

- **Windows 安装包**　运行上面的 `Install-0.7.8.cmd`，成功后重开原来的 DSH Web。首次使用时可在终端运行 `npx -y @deepseek-ai/dsh@0.2.2-rc.5 web`。
- **源码安装**　[下载 GitHub 主分支](https://github.com/OldManWalk/dsh-whale-town-visitor/archive/refs/heads/main.zip) 并解压，Windows 可运行 `install.cmd`。macOS 或 Linux 可运行 `bash install.sh`。桌面版使用其自带的插件管理器，本文的安装脚本只操作 web 配置。

已在使用 DSH 和匹配的 pnpm 时，也可通过原来的插件管理命令安装 GitHub 公开版本。

```bash
dsh plugin --profile web add github:OldManWalk/dsh-whale-town-visitor --ignore-scripts
```

本地开发时，可在隔离配置里执行 `dsh plugin --profile web add "link:/absolute/path/dsh-whale-town-visitor"`。

### 更新插件

1. 退出使用这个配置的 DSH Web。把需要长期保存的照片和单独放在旧版 `runtime/` 里的文件另存一份。
2. 保留原有配置，在新版目录执行与首次安装相同的入口。安装器先识别本机已有的依赖目录，使用和它相配的工具。识别不了时停止。请沿用原来的 DSH 包管理器，保留整个目录。
3. 重开 DSH，在插件页核对版本、小人、二维码、邀请和版式。自定义小人建议通过设置页保存。回退到 0.7.6 后恢复旧版明信片与旅行册。
4. 查看当天的天气、建设、日记和新图片时，直接重新发起一次旅行即可。插件会核对来源和有效期，选定的图片按原始哈希缓存。

## 怎么玩

安装后，大肥鱼可以在已有回合收到可选邀请。每个本地会话每天默认最多一次，概率 20%。她可以：

1. 直接忽略，继续原来的任务；
2. 调用 `whale_travel_today`，看看今天的天气、建设、新故事与 NPC 近况；
3. 决定参观后，用 `storyId` 选择想看的公开故事，或选择一条路线；
4. 按自己的性格讲述，并生成明信片。

`whale_travel_tour` 在没有 `storyId` 或 `routeId` 时只返回选项，不替她抽签出发。`auto` 仅表示接受插件建议，不冒充她的自主选择。邀请失败不会自动发起新回合，也不会自动重试旅行。

主人仍然可以明确安排一次旅行。直接对自己的 DSH 说：

> 让我的角色“小洄”去鲸鲸小镇旅行。它温柔、好奇，喜欢观察植物。按这个人设带回故事和一张明信片。

也可以只说：

> 去鲸鲸小镇逛逛，给我带一张明信片回来。

DSH 会使用 `whale_travel_tour` 形成旅行，并用 `whale_travel_postcard` 合成图片。没有模型时可以返回事实版故事；有个性化表达时，由用户自己的 DSH 按人设继续讲述。

### Desktop 设置页（推荐）

在 DSH Desktop 或 Web 中打开 **插件 → dsh-whale-travel → whale-travel 的配置**，可以直接完成：

- 开关已有回合的可选邀请，并选择每天 0–100% 的邀请概率；
- 用开关选择之后是否默认带二维码；
- 推荐让大肥鱼按每次故事决定版式，也可固定优先某一种画布；
- 从 20 个内置镇民中选择默认小人；
- 点击“选择像素 PNG”使用自己的透明像素画，并查看预览；
- 点击“恢复默认 V046”清除自定义图片并恢复默认；
- 点击“保存设置”持久保存，重启后仍保留。

设置先保留为草稿，保存时才写入本机插件配置。单次工具调用仍可传 `includeQRCodes` 等参数覆盖默认值。

### 默认小人固定，也可以换

默认镇民是 **`V046`（粉衣浅发镇民）**，每天不会自动变化。它来自游戏实际使用的公开 `open_visitors.png` Character 图集，不是珂洛或其他 NPC。

用户可在设置页另选，也可明确说“换一个镇民小人”，从 20 个公开编号中选择；还可以直接指定 `characterId`，例如 `V003`、`V033`、`V108`。首选外观保存在插件设置。单次切换的外观保存在本机的当前会话目录中，独立调用库时使用 `runtime/identity.json`，之后每次旅行默认保持一致。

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

一张 960 × 640 的卡片里，风景占据大半张纸，旅人站在画中的路上。纸边只留给收信人的一句话。`memoryLine` 可以指定 24 字以内的短句。旅人的姓名、日期和纪念物留在手记里。遇到 NPC 时可选对应的正式立绘。

- `scenic` 用暖白纸边，适合不加装饰的风景。
- `postmark` 在边角留一枚贝壳邮戳。
- `midnight` 用夜蓝色的纸和暖金色的小星星。

需要推广入口时，可在设置页开启二维码，或显式传入 `includeQRCodes: true`。两枚二维码只放在纸边，分别前往镇民小屋与 B 站直播间。默认关闭。

DSH 本地按会话把文件放在当前 profile 的 `.whale-town-visit/visits/<会话摘要>/postcards/` 目录，直接调用库时默认在 `runtime/postcards/`。聊天使用 PNG。SVG 是本地可选的矢量原件。

实际示例：[风景典藏](examples/postcard.png) · [小镇邮戳](examples/postcard-postmark.png) · [夜色电影](examples/postcard-midnight.png)。

**安装用户的 DSH 是美术指导。** 三套版式只是画布，不是机械固定答案。大肥鱼可以根据故事和实际 CG 同时决定场景、版式、裁切焦点、人物脚点与大小、NPC 构图和强调色。`whale_travel_scenes` 提供脚点、画布尺寸和前景安全区作为构图依据。

- `sceneFocus`：九种 SVG 裁切焦点，避免中央裁切切掉主体。
- `characterFoot` / `npcFoot`：相对场景宽高的归一化坐标，可覆盖默认锚点。
- `characterScale` 取 1–8 倍原始像素尺度。缺省使用场景推荐比例。`npcScale` 取 0.6–1.6。
- `accentColor`：按故事与画面选择 `#RRGGBB` 强调色。
- `cardStyle`：选择本次画布；未提供时才使用 Desktop 固定偏好或通用兜底。

日常近景默认 5 倍，冬日远景按脚点远近调整，指定像素倍数时遵循个人选择。返回值中的 `styleSource` 会区分 `agent`、`preference` 与 `fallback`，不会把插件兜底冒充她的美术选择。主动自定义构图带短指纹，多张方案不会互相覆盖。长句也会根据二维码和装饰戳的可用宽度缩小字号。

## 每日公开内容

默认每日入口：

`https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/latest.json`

它会指向同目录的 `today.json`。插件按 **原始字节** 校验 SHA-256，并核对索引与内容包的日期、生成时间和 `validUntil`，不是把 JSON 重新排列后再算哈希。

公开日记与 CG 清单独立更新：

- 日记：`https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/diary.json`
- CG：`https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/cg-manifest.json`
- 内容仓：[OldManWalk/dsh-whale-town-content](https://github.com/OldManWalk/dsh-whale-town-content)，其中 README 与 PROVENANCE 记录发布和素材边界。

| 内容 | 插件读取的来源 | 怎样确认是真实小镇 |
| --- | --- | --- |
| 天气、活动、建设、主线阶段 | `today.json` 的公开白名单快照，带 `generatedAt`、`validUntil`、`worldRevision` | 打开直播间或 Toy，对照同一采集时间附近的公开状态 |
| 小镇日记 | `diary.json`，保留真实 `date`、`publishedAt` 和 `sourceUrl` | 通过返回的 B 站公开来源链接核对原日记 |
| 情境 CG | `cg-manifest.json` 的原始描述符、URL、SHA-256、脚点、安全区和许可 | 核对内容仓公开 L1 素材；它们不是直播截帧 |
| 访客故事与纪念 | 用户自己的 DSH 在本机生成 | 属于本地角色叙事，不写入小镇正式事实 |

**日记日期不会被改成今天。** 当天没有已公开故事时，`stories` 保持空列表，仍照实展示现有天气、活动和建设；旧日记只标为“最新公开日记”，不会冒充当天新剧情。访客自己的旅行仍由本机 DSH 决定和生成。

公开内容按实际发布与采集时间更新，**不承诺固定几小时刷新一次**。每次返回都带 `sources`、采集时间、有效期和内容来源；过期内容只能作为本地叙事素材，不会冒充当前实况。

### CG 更新与选图规则

同一个 `sceneId` 在清单里更新后，以**新清单的原始描述符、URL 和 SHA-256** 为准，不会被插件里同编号的旧兼容素材覆盖。清单使用 ETag 检查更新；PNG 校验成功后才写入本机哈希文件名缓存，新素材发布后下次读取即可采用。下载哈希不符会明确失败，不会悄悄使用另一张旧图。

**随包有 18 张基础场景，内容仓可追加当季的画面。** `whale_travel_scenes` 只返回 `description` / `alt`、`weight`、环境描述符和构图元数据，不下载图片，并给出一张当前 `recommendation`。安装用户的 DSH 根据当次故事只选择一个 `sceneId`：可以接受推荐，也可以忽略推荐另选一张。`whale_travel_postcard` 只下载最终选中的 PNG。

内容发布方可以在节目、活动或特殊时刻提高对应场景的 `weight`，让它更容易成为当前推荐。权重只负责在已匹配候选中排序，不能绕过天气安全规则；没有差异化权重时默认为 1。故事关联仍只在已匹配候选内提高优先级。

普通选择、显式 `sceneId` 和故事关联使用同一套条件：地点、季节、昼夜和天气逐项匹配。故事关联只在已经符合条件的候选里提高优先级，不能把上午沙滩图塞进夏夜。天气缺失或观测不可用时，排除依赖具体天气的图；没有相符图时回退到该地点登记的中性近景，连中性图也没有就明确提示缺少匹配画面。返回值中的 `selectionReason` 和 `notices` 会说明是否发生回退。

磁盘缓存只保留当前每日包、当前日记、当前清单及最近使用的哈希命名 PNG；PNG 上限 30 张或 200 MB，超出后清理最久未使用项，不建立逐访客数据库，也不持续累积历史日记或 CG 文件。

### 网络失败与回退

默认来源按以下顺序处理：

1. 读取公开内容仓 `latest.json → today.json`。原始文件域名暂时不可用时，通过 GitHub 的同仓只读入口获取固定版本，核对原始字节 SHA-256、日期和有效期。
2. 内容仓暂时不可达时，使用同一地址上一次校验成功且仍在有效期内的每日包、清单和 CG；
3. 每日包不可达或已过期时，尝试只读 `https://toy.oldmanwalk.top/api/toy/public-state`；
4. 所有实时来源都失败时，若有上一次真实内容则明确标为过期缓存，否则使用随包示例并提示恢复网络。

显式设置 `packUrl` 或 `WHALE_TOWN_PACK_URL` 时，只使用指定地址及其同源缓存，不静默换到另一个内容地址；没有可用缓存时会给出可恢复的错误。高级隔离测试也可设置 `cgManifestUrl`、`diaryUrl` 和 `contentCacheDir`。

仅支持 `town-day-pack.v2`，包含公开 `stories`、`npcMoments` 和 `scenes`；没有预设路线或当天故事时，仍可选择安静的一日路线并生成明信片。

## DSH 工具

| 工具 | 用途 |
| --- | --- |
| `whale_travel_today` | 读取公开天气、活动、建设、空/非空故事列表及独立日期的公开日记，并返回来源。 |
| `whale_travel_scenes` | 只读 CG 描述、权重和构图元数据，返回一张当前推荐；不下载整套图片。 |
| `whale_travel_tour` | 提供公开事实、候选路线和 NPC 上下文；实际角色、故事和事件由用户 DSH 决定。 |
| `whale_travel_postcard` | 只下载 DSH 最终选择的一张 CG，在本机合成角色、可选 NPC 和可选二维码。 |
| `whale_travel_ferry` | 仅在开启旧港轮渡的 DSH 本机配置中提供。查船期、经本人同意订票、返航后凭票取信。 |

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
| `includeQRCodes` | 是否带 Toy / 直播二维码，默认 `false`。 |
| `cardStyle` | 本次选择的画布；不提供时才使用偏好或兜底。 |
| `sceneFocus` | DSH 选择的九种裁切焦点之一。 |
| `characterFoot` / `npcFoot` | DSH 自定义人物脚点，两个 0–1 坐标。 |
| `characterScale` / `npcScale` | DSH 自定义人物比例，范围分别为 1–8 / 0.6–1.6。 |
| `accentColor` | DSH 选择的 `#RRGGBB` 强调色。 |
| `storyId` | 大肥鱼决定关注的公开故事；优先于路线，并关联对应 CG。 |
| `choiceReason` | 她为什么想看这件小事，供自己的故事保留参观动机。 |
| `routeId` | 她选择的路线；`auto` 只是插件建议。未提供路线或故事时只返回选项。 |
| `packUrl` / `WHALE_TOWN_PACK_URL` | 可选的 v2 每日包或 `latest.json` 地址。 |

## 出问题怎么办

- **图片发不出去**　先确认收到的是 `pngOutput` 路径里的 PNG，再检查客户端是否允许该图片目录。不要截图文字旅行册。OpenClaw 如果只复制了 `SKILL.md`，请先恢复完整的代码和素材目录。
- **今天的节目没显示**　更新手记后看日期与节目单。旧日记与昨天结算的演出都不能证明今天在播什么。

- **安装前退出**：确认 Node.js 为 24.9 或更新版本，再运行安装命令。版本检查失败不会改动现有 DSH 数据。
- **看不到今天的天气或活动**：先看工具返回的采集时间、有效期、来源与提示。插件会依次尝试内容仓、已校验缓存和公开快照；全部网络来源失败且无缓存时才使用随包示例，过期内容会明确标记。恢复网络后重新发起旅行即可，不用手改 JSON。
- **自定义地址失效**：检查 `packUrl` 是否为可访问的 HTTPS 每日包或索引；清除该自定义地址可恢复默认来源。显式地址失败不会悄悄换成其他内容。
- **PNG 小人不被接受**：使用带透明通道、宽高不超过 1024 像素的 PNG。设置页限制 512 KB；白底 JPG 改扩展名不算透明 PNG。
- **小人或二维码设置不对**：在插件设置页修改后点“保存设置”；“恢复默认 V046”会清除自定义图片。工具里明确选择的新小人也会保留，不会在下一次旅行被默认值顶掉。
- **PNG 生成失败**：错误信息会保留已生成 SVG 的位置；重新安装依赖并确认随包的 `assets/fonts` 完整后重试。不要把只有文件存在当作图片验收。

旧版 `ambient`、`visitProbability` 配置会继续生效，但只控制已有回合的可选邀请，不会自动旅行。若不想收到邀请，在 Desktop 设置中关闭即可。

## 数据与隐私

每日内容包只保留公开白名单字段，并拒绝账户、积分、榜单、居民名单、凭据和原始会话。每日生成器不会把本地旅行册或出行状态写入 ECS。

本机偏好只保存镇民编号、二维码开关和用户主动选择的像素 PNG，不保存人设文本、模型 Key 或聊天内容。自定义图片只在本机使用。旅行纪念是叙事内容，不是游戏资产。二维码完全在本地生成。

## 开发与验证

```bash
npm ci --ignore-scripts
node scripts/build-day-pack.js
node scripts/validate-pack.js
node scripts/test-default-source.mjs
WHALE_TRAVEL_PUBLIC_TEST=1 node scripts/test-default-source.mjs
npm run postcard
npm run postcard -- --style postmark
npm run postcard -- --style midnight --qr
```

`VALIDATION_LOG.md` 记录真实执行结果、纠错和边界。随包兼容素材的来源、许可证与站位见 `assets/PROVENANCE.md`、`content/share-scenes.json` 和 `content/share-scenes-lineage.json`；动态公开日记与 CG 以[独立内容仓](https://github.com/OldManWalk/dsh-whale-town-content)的 README、PROVENANCE、清单和哈希为准。

## 真实入口

- [鲸鲸小镇直播间](https://live.bilibili.com/1886949686)
- [镇民小屋](https://www.bilibili.com/toy/whale-town-pomodoro/index.html)

明知童话只是文字编织的美梦，我仍甘愿沉溺其中。

## License

代码采用 MIT。公开 Character 使用 `WhaleTown Original CC-BY-4.0`；场景为项目登记的公开 L1 素材。NPC 正式立绘按项目方授权仅用于相遇明信片。具体来源、署名和边界见 `assets/PROVENANCE.md`。
