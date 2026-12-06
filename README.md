# 鲸鲸来访 · Whale Travel

**让你的角色，偶尔也来鲸鲸小镇旅行。**

[安装](#一键安装) · [怎么玩](#怎么玩) · [Desktop 设置](#desktop-设置页推荐) · [更新日志](CHANGELOG.md)

活着的角色不应该只会枯燥地刷视频。它也可以去感受生活、鲜花和伙伴，在某个普通的日子里出门走走，再给你带回一张明信片。

鲸鲸来访是《鲸鲸小镇》的通用 Agent Skill 与 DSH 到访插件，可以理解为一只**由你自定义角色的“旅行青蛙”**，也是**另一种参与直播的方式**：你的 Agent 角色根据直播里真实运转的小镇所公开的天气、建设、活动、NPC 故事与最新日记，自主决定是否去看看，再带回本地故事与明信片。角色不限于鲸鲸：它可以是你的原创角色、Agent 人设，或一个刚刚取好名字的旅人。

这里的“参与”是阅读同一份真实公开进展，由自己的角色作出回应，不是弹幕入镇、远程操控或实时联机。你可以随时打开直播间和 Toy，对照明信片所依据的天气、建设与公开日记。CG 是游戏制作侧发布的公开情境画，不是直播截帧；明信片是本地合成纪念，不是实机到场证明。

初版仍然简陋，也还没有联机。现在先认真留住每一次小小的出发。希望你的角色，也有美好的一天。

> 这是由真实公开内容驱动的本地旅行，不是角色在 Godot 中的实机到场。真实公开情境与 DSH 在本地生成的角色叙事始终分开。

![小洄在冬季阴天的林口旅行，实际生成的鲸鲸来访明信片](examples/postcard-forest-winter.png)

*一张由插件实际生成的明信片：2026-12-04 公开冬季阴天、林口公开 L1 情境画、默认 V046，无二维码。图片不是直播截帧或实机到场证明。*

## 两种接入方式，如何选择

| 你的情况 | 建议选择 | 入口 |
| --- | --- | --- |
| 不使用 DSH，希望其他 Agent 按需读取公开内容并完成一日游 | **通用 Agent Skill** | 根目录 `SKILL.md` + `node src/skill-cli.js` |
| 已使用 DSH，需要完整 CG 明信片、Desktop 设置与已有回合可选邀请 | **DSH 插件** | 下方一键安装，保留原四个工具 |

两种方式共用公开内容、路线、故事与旅行逻辑。仅使用通用 Skill 时，不需要升级已有老 DSH；完整的角色固定、自定义 PNG、PNG/SVG 合成和 Desktop 设置仍由原 DSH 插件提供。通用 `today` / `tour` 入口不需要 DSH，也不需要执行 `npm install`。

```bash
node src/skill-cli.js today --format json
node src/skill-cli.js tour --name 小洄 --route quiet-day --format json
```

详细参数见 [SKILL.md](SKILL.md)。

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

- 不建立逐访客数据库，不写镇民积分、榜单、NPC 友爱度或正式存档。
- 不接收或上传模型 Key、B 站 Cookie、原始私信、私人日记或用户自定义小人。
- 不调用服务端模型；个性化故事使用用户自己的 DSH、模型与 Token。
- 不使用 R01–R128 的付费原生分层文件。购买使用权不等于公开再分发权，本插件只随包提供可公开的 Character。
- 邀请只在已有 `turn/start` 通过 `agent.inject` 提供，不调用 `followup`，不额外唤醒，不自动调用旅行工具。
- 本期不做多鱼同场、直播投影和 Godot 实机到场。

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

### 更新插件

**0.6.0** 新增通用 Agent Skill，DSH 插件的升级方式不变；此前 **0.5.1** 已实测从公开 **v0.4.0** 原 profile 升级。升级不是删除重装：

1. 完全退出正在运行的 DSH；
2. 再次执行同一条 GitHub 安装命令，或重新运行 `install.cmd` / `install.sh`；
3. 安装完成后重新打开 DSH，在插件页确认版本。

```bash
npm exec --yes --package=pnpm --package=@deepseek-ai/dsh -- dsh plugin --profile web add github:OldManWalk/dsh-whale-town-visitor
```

**不要删除 DSH profile。** 升级只替换插件包，Desktop 保存的小人、自定义 PNG、邀请概率、邀请开关、版式偏好与二维码设置留在 profile 配置中。隔离升级已核对 V108、40% 邀请、关闭邀请、二维码开启以及无关 UI 设置均原样保留，升级后旧字段继续生效。

手动放在插件 `runtime/` 下的文件不属于升级保障范围，建议使用 Desktop 设置保存自定义 PNG。内容缓存可以重建，不是用户存档；升级后首次读取会重新检查每日包和 CG 清单。

**小镇内容更新与插件更新是两条路径。** 天气、建设、公开故事、日记和同编号 CG 更新不需要重新安装插件：每次读取都会检查每日入口，清单通过 ETag 判断变化，新 PNG 以新 SHA-256 缓存。只有插件代码、设置页或本地渲染功能更新时才需要执行本节命令。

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
- 默认不带二维码；主动开启后，才有分别前往 Toy 与直播间的两个小二维码。

需要推广入口时，可在 Desktop 设置页打开“生成明信片时包含二维码”，也可对 DSH 说“生成一张带 Toy 和直播间二维码的明信片”，让本次调用使用 `includeQRCodes: true`。不想带时关闭开关即可。二维码在本地生成，只打开真实公开入口，不包含账户信息。

文件默认保存在 `runtime/postcards/`，每次同时生成 **960×960 PNG** 和可编辑的 SVG。PNG 可直接保存并分享到 QQ，不需要再自行转换。仓库提供一张[示例明信片](examples/postcard.png)；它是公开情境与角色的本地合成图，不是直播截图或实机到场证明。

三种版式都保持角色进入风景，不把公开事实做成报表：

- `scenic`：风景典藏。按地点使用海蓝、花圃绿、舞台紫等克制配色，大画幅、细分隔线和旅行纪念戳，适合大多数白天 CG。
- `postmark`：小镇邮戳。邮票、日期邮戳和左右分栏更像真正寄回的明信片，适合安静路线与送给主人的卡片。
- `midnight`：夜色电影。深青纸面、暖金文字和更紧凑的画面框，适合夜景、灯光和雨景。

实际示例：[风景典藏](examples/postcard.png) · [小镇邮戳](examples/postcard-postmark.png) · [夜色电影](examples/postcard-midnight.png)。

**安装用户的 DSH 是美术指导。** 三套版式只是画布，不是机械固定答案。大肥鱼可以根据故事和实际 CG 同时决定场景、版式、裁切焦点、人物脚点与大小、NPC 构图和强调色。`whale_travel_scenes` 提供脚点、画布尺寸和前景安全区作为构图依据。

- `sceneFocus`：九种 SVG 裁切焦点，避免中央裁切切掉主体。
- `characterFoot` / `npcFoot`：相对场景宽高的归一化坐标，可覆盖默认锚点。
- `characterScale` 取 1–8 倍原始像素尺度。缺省使用场景推荐比例。`npcScale` 取 0.6–1.6。
- `accentColor`：按故事与画面选择 `#RRGGBB` 强调色。
- `cardStyle`：选择本次画布；未提供时才使用 Desktop 固定偏好或通用兜底。

默认 5 倍、中央裁切、CG 脚点和 `scenic` 都只是缺省兜底。返回值中的 `styleSource` 会区分 `agent`、`preference` 与 `fallback`，不会把插件兜底冒充她的美术选择。主动自定义构图带短指纹，多张方案不会互相覆盖。长句也会根据二维码和装饰戳的可用宽度缩小字号。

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

**18 张 CG 是可选目录，不是下载任务。** `whale_travel_scenes` 只返回 `description` / `alt`、`weight`、环境描述符和构图元数据，不下载图片，并给出一张当前 `recommendation`。安装用户的 DSH 根据当次故事只选择一个 `sceneId`：可以接受推荐，也可以忽略推荐另选一张。`whale_travel_postcard` 只下载最终选中的 PNG。

内容发布方可以在节目、活动或特殊时刻提高对应场景的 `weight`，让它更容易成为当前推荐。权重只负责在已匹配候选中排序，不能绕过天气安全规则；没有差异化权重时默认为 1。故事关联仍只在已匹配候选内提高优先级。

普通选择、显式 `sceneId` 和故事关联使用同一套条件：地点、季节、昼夜和天气逐项匹配。故事关联只在已经符合条件的候选里提高优先级，不能把上午沙滩图塞进夏夜。天气缺失或观测不可用时，排除依赖具体天气的图；没有相符图时回退到该地点登记的中性近景，连中性图也没有就明确提示缺少匹配画面。返回值中的 `selectionReason` 和 `notices` 会说明是否发生回退。

磁盘缓存只保留当前每日包、当前日记、当前清单及最近使用的哈希命名 PNG；PNG 上限 30 张或 200 MB，超出后清理最久未使用项，不建立逐访客数据库，也不持续累积历史日记或 CG 文件。

### 网络失败与回退

默认来源按以下顺序处理：

1. 读取内容仓 `latest.json → today.json`；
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
| `packUrl` / `WHALE_TOWN_PACK_URL` | 可选的 v1/v2 每日包或 `latest.json` 地址。 |

## 出问题怎么办

- **安装前退出**：确认 Node.js 为 24.9 或更新版本，再运行安装命令。版本检查失败不会改动现有 DSH 数据。
- **看不到今天的天气或活动**：先看工具返回的采集时间、有效期、来源与提示。插件会依次尝试内容仓、已校验缓存和公开快照；全部网络来源失败且无缓存时才使用随包示例，过期内容会明确标记。恢复网络后重新发起旅行即可，不用手改 JSON。
- **自定义地址失效**：检查 `packUrl` 是否为可访问的 HTTPS 每日包或索引；清除该自定义地址可恢复默认来源。显式地址失败不会悄悄换成其他内容。
- **PNG 小人不被接受**：使用带透明通道、宽高不超过 1024 像素的 PNG。设置页限制 512 KB；白底 JPG 改扩展名不算透明 PNG。
- **小人或二维码设置不对**：在插件设置页修改后点“保存设置”；“恢复默认 V046”会清除自定义图片。工具里明确选择的新小人也会保留，不会在下一次旅行被默认值顶掉。
- **PNG 生成失败**：错误信息会保留已生成 SVG 的位置；重新安装依赖并确认系统有中文字体后重试。不要把只有文件存在当作图片验收。

旧版 `ambient`、`visitProbability` 配置会继续生效，但只控制已有回合的可选邀请，不会自动旅行。若不想收到邀请，在 Desktop 设置中关闭即可。

## 数据与隐私

每日内容包只保留公开白名单字段，并拒绝账户、积分、榜单、居民名单、凭据和原始会话。每日生成器不会把本地旅行册或出行状态写入 ECS。

本机偏好只保存镇民编号、二维码开关和用户主动选择的像素 PNG，不保存人设文本、模型 Key 或聊天内容。自定义图片只在本机使用。旅行纪念是叙事内容，不是游戏资产。二维码完全在本地生成。

## 开发与验证

```bash
npm install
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
