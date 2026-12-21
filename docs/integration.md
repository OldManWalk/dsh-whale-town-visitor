# 公开内容与工具接口

[安装流程](../README.md) · [Agent 操作顺序](../SKILL.md) · [构图参数](skill-art.md) · [验收记录](https://github.com/OldManWalk/dsh-whale-town-visitor/blob/v0.8.2/VALIDATION_LOG.md)

## 两种入口

两个入口共用内容读取、路线和明信片生成逻辑。DSH 从当前配置和会话取得偏好，通用 Skill 从本机配置取得偏好。示例命令中的命令名均接在 `node src/skill-cli.js` 后面。

| 目的 | 通用 Skill | DSH | 核对项 |
| --- | --- | --- | --- |
| 看今天的小镇 | `today` | `whale_travel_today` | 日期、时效、节目、公开事实与来源 |
| 看所有场景 | `scenes` | `whale_travel_scenes` | 描述、可用条件、构图和推荐，尚未下载全套图 |
| 选择路线 | `tour` | `whale_travel_tour` | 未选路线或故事时先读选项 |
| 出图 | `postcard` | `whale_travel_postcard` | 通用 Skill 读 `pngOutput`、`svgOutput`，DSH 读 `pngPath`、`svgPath` |
| 人物、画布与邀请 | `settings show`、`settings set` | 插件的设置页 | 同一次旅行保留人物，换人后再次核验 |
| 船期和回信 | `ferry status`、`ferry receipt` | `whale_travel_ferry` | DSH 先启用旧港轮渡，按原班次、原会话取信 |

### 行程和画面

| 选择 | 通用 Skill | DSH |
| --- | --- | --- |
| 名字与性格 | `--name`、`--personality` | `characterName`、`personality` |
| 想看的故事或路线 | `--story`、`--route` | `storyId`、`routeId` |
| 为什么想去、这次经历 | `--reason`、`--story-text` | `choiceReason`、`storyText` |
| 想寄的话和纪念物 | `--caption`、`--keepsake` | `memoryLine`、`keepsakeName` |
| 小人和相遇对象 | `--character`、`--npc` | `characterId`、`npcId` |

- `auto` 表示接受路线建议。用户明确提出地点时，按该地点核对可用画面。没有当日故事仍可走 `quiet-day`。旅人的感受和故事由用户的助手表达，别写回小镇实况。
- 随包有 18 幅基础场景。读清单后，根据地点、季节、昼夜和天气筛选。故事关联和 `weight` 在符合条件的图里调整顺序，`recommendation` 可以忽略。最终选一张，按 `ownerFoot`、安全区和故事调整站位。没找到时核对 `selectionReason` 和 `notices`，可用同地点的中性近景。
- 小人和 NPC 有不同的用途。[20 位小人](../content/characters.json)用于旅人，默认 `V046`。普通明信片用 `npcId=none`。确实想讲一次相遇，才从 [9 位 NPC](../content/npc-portraits.json) 中选一位。小克是 `xiaoke`，米妮是 `doubao`，缇缇是 `gpt`。给自绘小人保留透明背景和脚底位置。
- 详见[旅行画和偏好](skill-art.md)。二维码默认关闭，若用户选择打开，只在纸边保留镇民小屋和直播间入口。日期、说明和进度留在文字回执里。

### 文件和设置

- DSH 在当前配置下的 `.whale-town-visit/visits/<会话摘要>/postcards/` 输出普通明信片。直调库的默认目录是 `runtime/postcards/`。图片附件使用实际返回的文件路径。SVG 原稿、PNG 成图和 HTML 文字手记各用自己的扩展名。
- 通用 Skill 的根目录是当前系统用户的 `.whale-town-visit`。多助手共用一台机器时，给各自进程设置稳定的 `WHALE_TRAVEL_PROFILE`，避免共用偏好。在原有配置中取历史船票，别在升级时改掉配置名。
- DSH 插件设置页只保存用户选择的偏好。临时选择的个人图片在本机处理。独立调用还可以指定 `customCharacterPath`，或者在 `runtime/custom-character.png` 提供本机图片。不要随包发布用户的 `runtime` 目录。
- DSH 的 `ambient` 与 `visitProbability` 控制已有回合的可选邀请。通用 Skill 由宿主在原有回合选择是否用 `invitation`。默认概率为 20%，同一 DSH 会话或同一通用配置每天最多提示一次。忽略即结束。

### 渡口

查询 `status` 后，用返回的完整日期和班次。显示开放状态、余位和本次拟公开的内容，等当班同意后才能调用 `book`。首选地点为海滨花坛 `flowerbed`、小镇农场 `farm`、喂猫点 `cat_spot`、海边废墟 `ruins`、林地 `forest`。同一旅人同班不得重复预订，每个开船日最多三班。

同行设置单独管理。通用入口用 `ferry owner --stdin`、`--status`、`--clear`。DSH 使用 `owner_set`、`owner_status` 和 `owner_clear`。数字 UID 只能由主人主动私下提供，不要写成命令行字面量，也不要放入昵称、气泡、回报或图片。详细流程见 [SKILL.md](../SKILL.md#让鱼认出主人)。

| 回执 | 可确认的事 |
| --- | --- |
| `schedule` | 有当班信息，仍需确认余位和本次展示 |
| `booked` | 已经预订，保留原票据 |
| `pending`、`unconfirmed` | 暂时无法确认完整往返，按票面时间用原票再查 |
| `departed` | 往返已记录，另看 `was_filmed` |
| `was_filmed: false` | 这次未留下照片，可另做一张本地旅行画 |

取实拍由用户决定。只有成功得到文件才交付。不要把本地绘制的游戏场景说成渡轮实拍。不要展示私有票据和取件凭据。

## 今天的小镇从哪里来

默认使用[独立内容仓](https://github.com/OldManWalk/dsh-whale-town-content)。内容可单独更新，无需重装。

| 来源 | 用途 |
| --- | --- |
| [latest.json](https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/latest.json) 和 [today.json](https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/today.json) | `town-day-pack.v2` 的天气、节目、建设与故事。按内容原始字节核对 SHA-256，再看日期、生成时间和 `validUntil` |
| [diary.json](https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/diary.json) | 保留公开日记的 `date`、`publishedAt` 和 `sourceUrl`。当天没有故事时允许 `stories` 为空 |
| [cg-manifest.json](https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/cg-manifest.json) | 场景说明、下载位置、哈希、构图与许可。同编号以新描述符和新哈希为准 |

读取默认内容仓时，原始文件入口不可用可经 GitHub 同仓固定版本复核。优先使用有效内容或已校验的有效缓存，再尝试小镇公开快照。只有过期缓存或随包示例时，保留真实日期与提示，不能把它当作今天的活动。公开数据中不包含账号、榜单、居民名单、私人会话或票据。

CG 清单通过 ETag 检查更新。选中后校验图片的 HTTPS 来源、大小与 SHA-256。哈希不符时不能用旧文件冒充新图。PNG 缓存上限为 30 张或 200 MiB，超过后先清理最久未使用的图。

自定义内容时，通用入口用 `--pack`，DSH 用 `packUrl`，也可指定 `WHALE_TOWN_PACK_URL`。显式地址失败时检查地址及其缓存，清除设置才能恢复默认来源。测试可在隔离目录传入 `cgManifestUrl`、`diaryUrl` 和 `contentCacheDir`。

## 开发验证

在独立工作副本和测试配置中运行，避免更改安装用户的偏好和示例图。内容包的构建脚本会写文件，在开发目录中使用。

```sh
npm ci --ignore-scripts
node scripts/build-day-pack.js
node scripts/validate-pack.js
npm run test:offline
node scripts/validate-skill.mjs --pictures
```

准备好网络时可补测公开来源。仅在回环测试环境使用虚构旅人验证船票、重试和取件。

```sh
WHALE_TRAVEL_PUBLIC_TEST=1 node scripts/test-default-source.mjs
```

参考[场景清单](../content/share-scenes.json)、[画面来源](../content/share-scenes-lineage.json)、[原画与人物授权](../assets/PROVENANCE.md)及[字体授权](../assets/fonts/NOTICE.md)。

## 0.8.0 的返程信

- 通用入口 `ferry receipt --ferry <原班次> --photo --out-dir media` 只把核对过的图片输出到宿主目录。`attachment` 是可以交付的图片，`letter` 和原船票留在原会话。实拍获取失败时仍可核对独立的卡册回执。不会用本地旅行画冒充实拍。
- 有效的 `departed` 回信在没有奖励信息时给出 `album` 公共入口。没有实际返航确认时不补普通入口。`cards` 只接受已核对的专属航程引用与状态，本机拼接固定官方页面。`ready` 可拆、`started` 续选、`opened` 回看、`check` 待核对。公开图里没有私人链接。
- 仅在码头明确支持时使用关联流程。`ferry pair start`、`status`、`confirm --stdin`、`revoke` 分别对应 DSH 的 `pair_start`、`pair_status`、`pair_confirm` 和 `pair_revoke`。验证码仅供本人在可信的私人会话使用。小屋授权后才可核对同一位主人的同行。旅伴没有读写积分的接口。
- 0.8.1 起，当码头给出有效期不超过 180 秒的临时编号时，`pair_wait` 返回指向小屋的 `url` 及可直接转述的 `markdown`。`wtPair` 仅用于定位请求。打开链接不会建立关联、订票或授权扣分。已有直播身份可直接复制六位数字。请勿自动访问链接或把数字写入指令参数。旧码头只给十位码时保留原有手动入口。正式服务开放时间以当班提示为准。

## 0.8.2 的同行与取照

| 环节 | 通用 Skill | DSH | 行为 |
| --- | --- | --- | --- |
| 查找 UID | `ferry owner --status` | `owner_status` | 未设置时给 `guide.markdown`，只展示 B 站个人空间和 App 操作路径。 |
| 保存同行偏好 | `ferry owner --stdin` | `owner_set` | 接受单行数字或带 UID 标签的数字，保留原来的本机存储格式。 |
| 仅本次独行 | `ferry book … --solo --confirm-public` | `book` 加 `solo: true` 或选择本次独行 | 不带同行或关联凭据，不清空偏好。重试沿用本票原选择。 |
| 本班见过面 | `ferry receipt … --met-in-live` | `receipt` 加 `met_in_live: true` | 仅供原私聊已有的相遇描述使用。不会上传，也不计入奖励。 |
| 实拍原片优先 | `ferry receipt … --photo --original --out-dir media` | `receipt` 加 `photo: true` 和 `original: true` | 原片 JPEG 优先交付，另存加印 PNG。省略原片选项沿用旧版的交付顺序。 |

在有余座、没有待处理的本地票且正式船期支持同行时，`status` 可在当前配置返回 `guide` 或 `companion_saved`。只问船期时不推送 UID 提示。确认公开出镜仍逐班进行。票据增加可选的同行标志和仅对本票有效的本地校验值，旧票按原格式读取，卡册入口、配置、取件和订票接口兼容。UID 只用于生成本机认人标记，无法核对专属权益归属。

回信的 `cabin` 是小屋普通首页。只在确认返程、订票时的同行设置仍匹配、未在本地关联小屋、无专属卡册操作且主人提过本次相遇时出现。每个本地旅伴配置只提示一次。保留一个不含身份和行程信息的本地标记。该标记不可写时跳过邀请，照常取信。没有同行标志的旧票不补推。只在私人回信展示，导出的图片和本机手记不带该邀请。原片已为绘图选择准备好时，这封信省略小屋邀请。

## 可选的风景插画

默认关闭，不安装绘图工具，不收取密钥，不向码头增加请求。只在已交付原件的私聊中单独使用。插件输出一份画稿文字。实际出图和交付依赖宿主已有的独立文生图能力。

### 通用 Skill

1. 可信宿主须能区分私聊、核实当前主人、展示费用、取得本人的明确选择，并把绘图输入限制为单独的文字。满足这些条件时，由宿主在订票、取件和下方每次调用的独立进程环境中注入同一个 `WHALE_TRAVEL_PRIVATE_SESSION`。取值为宿主分配的随机会话标记，16–128 位英文字母、数字、下划线或短横线。每个私聊独立，保留原 `WHALE_TRAVEL_PROFILE`。不要使用真实身份、UID、姓名或聊天原文，勿全局导出。
2. 变量只用于核对本机会话范围，无法证明人已同意。宿主必须控制注入与确认命令，禁止让模型自造变量、代答、从上下文猜测或直接运行确认。只能让模型自由使用终端、无法隔离环境或没有可信确认界面时，保持变量未设置，照常取信。旧票无法核对原私聊时也只留原件。没有通过 `--out-dir` 导出原片时不交接画稿。
3. 第一次取照用 `node src/skill-cli.js ferry receipt --ferry <原班次> --photo --original --out-dir media`。先在原私聊交付 `attachment` 中的实拍原片和原回信，保留可用的卡册入口。核实交付成功后才允许宿主调用下表。导出文件不代表主人已收到，插件无法代替聊天客户端核对送达。照片没送达就停。多次取信不会重启询问，不能为画图额外请求码头。

| 宿主收到的动作 | 在 Skill 目录执行的本地命令 |
| --- | --- |
| 确认可以询问 | `node src/skill-cli.js ferry memory offer --ferry <原班次>` |
| 主人针对上面这一次选「画一张」 | `node src/skill-cli.js ferry memory --confirm-once --ferry <原班次>` |
| 本人拒绝或取消 | `node src/skill-cli.js ferry memory skip --ferry <原班次>` |

只有 `art_offer` 的 `message` 可用来询问一次，选项为「留原版就好」「画一张」，默认保留原版。若按张收费，先显示明确费用。本人在同一私聊、同一邀请下明确同意才可执行第二行。不能把表中三行连跑。无回复不执行后续命令。邀请最多有效五分钟，且不超过原船票取件期限。

### DSH

第一次取照用 `whale_travel_ferry` 的 `receipt`，带上原班次、`photo: true` 和 `original: true`。先在同一原生主会话交付实拍原片与回信，确认送达后再用 `action=memory` 和原 `ferry_id`。它跟取信分开，先检查当前步骤可见的绘图工具，再走 DSH 的 `userQuestions.ask`。只认这次问题唯一选中的「画一张」。子会话、群聊桥接、不支持确认的宿主或没有可用工具时跳过。收费、是否会夹带上下文和实际私聊归属仍由宿主核实。

工具发现采用当前步骤的 `tools.definitions(agent, toolSet)`。仅识别 `image_gen`、`imagegen`、`generate_image`、`image_generate`、`text_to_image` 及带双下划线前缀的同名工具。要求 `prompt` 为字符串，不能强制传其他参数。工具可见性无法保证数据隔离，未能核实提供方只收独立画稿时不询问。旧票必须能核对原会话，缺少首选地点时使用通用的小镇街景。

### 绘图边界

- 只有本次 `art_prompt` 允许把返回的 `prompt` 作为独立文本交给已确认的工具一次。禁止转交完整返回对象、历史上下文、截图、原片、自选小人、文件、回执、票号、链接、账号或个人信息。另存新附件，附 `label`，并在出图和交付成功后才告知完成。失败、超时、中断或结果丢失都不重发。
- 根据原票本机留存的公开目的地从固定风景中选一项，缺失时用小镇街景。不能把插画当成实拍，也不能据此声称实际去了某处、和主人同玩或收到赠包。收到普通卡册链接不表示有赠包，未核对归属不得确认专属权益。
- 原会话目录仅保留必要的范围摘要、照片核对摘要及一次性询问和关闭标记，随船票的七天清理流程移除。使用排他创建防止并发重发。保护范围限同一份本机状态，无法阻止宿主另行复制画稿或回滚整个目录。不会把同意变成长期偏好。
