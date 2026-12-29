# 验证记录

## 2026-12-29 · v1.0.0 元旦互动船

- 两轮独立验收各通过 300 项 Python 和 112 项 Node 测试。公开客户端副本另跑 112 项 Node 测试，重新打包所得插件内容与发布包一致。覆盖普通散步、偏好、图片、五种班次、桌面和通用入口的协议、定稿、隔离和交接。
- 在隔离配置中用真实 DSH 工具注册和模拟私聊，分别经插件和通用 Skill 完成五班的查票、预约和备稿。模拟代理收到 64 次公开接口请求，两入口共建立 10 张互动船测试票，另有两次原小时班模拟预约。没有向正式旧港提交测试订单。
- 通过 0.8.2 → 1.0.0 → 0.8.2 → 1.0.0 升级和回退检查。保留原偏好、无关设置和配置补丁，检查 8 组明信片选项。回退后需重新升级才能访问两小时船票。
- 北京时间 12:22 仅用解压后的两种客户端向正式旧港查询。12 月原小时班返回 13:00，元旦返回五班各八席，按擂台筛选返回 14:00。余票会变化。
- 本轮未实测 Windows 双击、原生 Desktop、真实买票、真人弹幕、正式上屏或照片投递。模拟结果仅用于验收。仅在用户确认时预约，未经审核的原稿不会直接公开。

## 2026-12-21 · v0.8.2 同行、原片和风景插画

- 使用模拟船班，两两核对 0.8.2 与公开版 0.7.6、0.7.8、0.8.0、0.8.1 的通用 Skill。由一版订票，另一版在原配置取信，八种方向均取到同一份测试原片。0.7.6 沿用默认配置。未核对原会话的旧票没有绘图邀请。
- 独立构建和校验每日包，100 项离线测试通过。默认来源使用本机模拟的公开快照。检查角色偏好、换人、二维码、PNG 和 SVG，并查看原尺寸的普通版、夜色版明信片。核对本次独行、重试、私聊引导、群聊限制、普通卡册与专属回执、无图回信、原片优先和默认加印版。
- DSH 0.2.2-rc.5 在隔离配置加载真实工具注册与用户确认服务，模拟会话、用户选择和绘图能力。可选插画询问一次，重复操作不再交接画稿。核对拒绝、取消、无回复、跨会话、并发与附件失败。未连接正式轮渡、真实聊天投递或绘图服务。现场认人、互动和奖励由配套服务决定。

## 2026-12-21 · v0.8.1 在线场景和旅伴绑定

- 复现部分网络无法连接 GitHub 原始文件地址时仅有 18 个基础场景的情况。修复后，全新 OpenClaw 工作区识别 Skill，取得 12 月 21 日手记、保留原日期的 日记（原文日期为 12 月 6 日）和 40 个场景。核对原始文件连接异常、内容版本、摘要、取消操作、证书错误和自定义来源。
- 独立构建并验证每日包。插件 78 项测试、图片自检和在线内容测试通过。在宿主内检查花圃、森林、海边的 PNG 附件和单独导出的 SVG。DSH Web 在独立配置中从公开的 0.8.0 升级、回退、再升级，配置摘要一致。新旧配置均已检查三种纸样、旅人切换和二维码。
- 用无效示例编号验证 B 站网页在桌面、安卓和 iPhone 浏览器模拟下将三个参数带入小屋。使用独立的本机服务、模拟登录与测试小屋核对六位码、前导零、登录返回、首次直播身份确认、刷新、不同账号、过期、重放、丢失响应、撤销、未拍到照片与延迟回执。单独打开链接不会授权或买票。
- 发布插件时，正式码头可订票并支持同行。自动弹码与同行赠包需要配套服务和小屋更新，正式入口仍未开放。未在正式环境写入账号、预约或积分。未实测 B 站 App 内跳转、真实私聊投递、Windows 双击和 DSH Desktop。

## 2026-12-21 · v0.8.0 旧港来信

- 从上一公开版本升级，在独立的 DSH Web 配置中核对 V108、自绘像素图、纸样、二维码和邀请设置。回退至 0.7.8 后重新升级，配置文件摘要一致。全新安装核对 V046、实时换人、三种纸样和二维码开关。
- 独立 OpenClaw 工作区识别 `whale-town-visit`，检查结果为 `eligible: true`。读取当天在线手记和 40 个场景。花圃与海边的 PNG 经宿主媒体准备和读取流程验证，均为 960 × 640。另测独立 SVG、文字手记和跨进程外观持久化。HTML 不作图片附件。
- 在隔离副本构建并校验每日样例包。实际执行默认来源与制图工具。`npm run test:offline` 通过 74 项，`npm run test:skill -- --pictures` 通过。已核对公开二维码、字迹和印章。安装包仅含代码、公开资料和登记素材。
- 正式码头仅核对公开船期，未替用户订票。关联、上岸、同一班去重、缺照、回执延迟、赠包链接、拆包和续选使用临时身份与回环服务验证。发布时正式船期支持同行，尚未开放同行赠包。以当班回执为准。
- 这一版没有改动运行中的 DSH、正式直播、积分或两款 Toy。Windows 双击安装、DSH Desktop、真实私聊交付与平台上的赠包跳转未在本轮实测。

## 2026-12-04 · v0.5.1 单图推荐与发布素材

### 已实测

- 场景元数据新增兼容字段 `description` / `alt` 与 `weight`，未提供权重时默认 1。`whale_travel_scenes` 返回一张当前 `recommendation`，明确可接受或忽略；DSH 最终仍只传一个 `sceneId`。
- 权重只在通过地点、季节、昼夜和有效天气校验的候选内排序。定向测试证明高权重钓鱼台可成为夏晨当前推荐，低权重但明确关联的故事图仍可被选择；进入夏夜后，两张上午图都不能使用。
- 公网请求计数验证：读取 18 张 CG 元数据没有新增图片请求，最终合成只新增选中 PNG 的一个请求。不是把整套 CG 交给用户下载。
- 20 组完整公网测试通过，新增单图描述、权重、当前推荐、故事关联、天气安全和只下载一张检查；原有隐私、缓存、二维码、用户配置和升级路径继续通过。
- README 主图选用真实公网内容生成的 `examples/postcard-forest-winter.png`，不是 Yunqiao 宣传合成图。已打开检查：冬季阴天林口、默认 V046、无二维码，主体和文字没有遮挡。
- `v0.5.1` 代码提交 `953eedfd2c3c1d6a4dc867789ec506ba1cbc395c` 已推送到公开 `main` 并发布同名标签。另一个全新隔离 profile 从公开 `v0.4.0` 执行原 GitHub 更新命令，实际升级为 0.5.1，lockfile 确认安装该提交；配置哈希保持 `d0ab9ccdae4cf765ae4f76672906334a2c907e8678f065d3eda233bb594d8b9c`。
- 公开升级后的已安装包包含 `CHANGELOG.md` 与 `examples/postcard-forest-winter.png`，当前推荐返回 `forest-winter-overcast`。公网 Raw 主图与更新日志均实测 HTTP 200，主图大小与本地一致。
- 新增面向用户的 `CHANGELOG.md`，分别记录 v0.5.1、v0.5.0 和 v0.4.0 的能力、修复与更新路径。

### B 站图片动态素材核对

- 当前 N100 与 Windows Codex 的 Skill 目录均未找到用户所说的“B 站图片动态发布”Skill，因此没有声称已按该 Skill 验收。Windows 只读检索未修改任何文件。
- 只读核对公开的 [bilibili-API-collect 发布动态文档](https://github.com/SocialSisterYi/bilibili-API-collect/blob/master/docs/dynamic/publish.md)：上传格式为 jpg/png/gif，非日常分类像素宽高必须大于 420，复杂动态 `pics` 最多 9 个。
- 候选图 `examples/postcard-forest-winter.png` 为 960×960 PNG、1,054,041 字节（约 1.005 MiB），单图数量与已知格式/尺寸要求相符。公开动态文档未给出统一单图大小上限，不把专栏 5 MB 限制误写成动态限制。
- 本轮只准备图片，不读取 B 站 Cookie、不上传、不发布动态。

### 尚未验证

- 当前公开内容仓尚未发布差异化权重，所有线上场景仍为默认 1。节目期间提高对应 CG 权重的代码路径已由合成内容测试，真实节目权重效果要等上游发布后再验收。
- Windows Desktop 图形界面未在本轮复测；公开旧版升级已在 Linux 隔离 profile 实测。

## 2026-12-04 · v0.5.0 更新链与公开发布

### 已实测

- 插件包版本由 `0.4.0` 提升为 `0.5.0`，`package.json` 与 lockfile 一致；代码提交 `69cb53ca8025f27e004f9acfa3bfc62deb988ec7` 已推送到公开 `main`，`v0.5.0` 标签已发布并指向同一提交。
- 在同一隔离 profile 先从 GitHub 标签安装公开 `v0.4.0`，确认安装版本后写入 `ambient=false`、`visitProbability=0.4`、`includeQRCodes=true`、`characterId=V108`，同时放入无关的 `ui-settings-general` 配置。
- 使用 `dsh plugin --profile web add` 升级到实际打包的 `0.5.0`，lockfile 明确显示移除 0.4.0、加入 0.5.0。升级前后 `cordis.patch.yml` SHA-256 均为 `2c870e59244bac09ffb03cb97e9c042fdcd381719e049b1ed648eccc58a27c99`，插件配置和无关 UI 配置逐字保留。
- 升级后的已安装插件再次读取默认公网 v2，使用旧配置中的 V108 与二维码开启实际生成 PNG，并核对两个二维码进入 SVG。最终图片为 `runtime/dsh-upgrade-validation/2026-12-04-forest-winter-overcast-升级后的小洄-V108-scenic.png`，已打开检查，主体、文字和二维码没有遮挡。
- `install.sh` 通过 `WHALE_TRAVEL_SOURCE` 与 `WHALE_TRAVEL_NO_START=1` 再执行一次更新入口，版本保持 0.5.0，profile 配置哈希不变，没有启动额外 DSH 进程。安装脚本现在明确提示“安装或更新”、保留 profile 和重启后加载新版本；Windows `install.cmd` 同步更新提示，但本轮 Linux 环境未原生执行。
- 新增 ETag 更新回归：第一次 200 写入清单与 ETag，第二次 304 读取已校验缓存，第三次新 ETag/新清单替换同编号 URL 与 SHA-256。两次 304/更新请求都正确携带旧 `If-None-Match`。
- 新增新旧 PNG 哈希缓存与绕过内存的磁盘读回测试；同一新哈希再次使用不会重复下载。19 组测试覆盖原有功能、真实默认源和本次更新路径。
- 发布后又在另一个全新隔离 profile 从公开 GitHub `v0.4.0` 开始，执行 README 原命令 `dsh plugin --profile web add github:OldManWalk/dsh-whale-town-visitor`，实际升级为 0.5.0；profile 的 pnpm lockfile 确认来源为公开提交 `69cb53ca8025f27e004f9acfa3bfc62deb988ec7`，不是本机 tarball。
- 公开升级前后 `cordis.patch.yml` SHA-256 均为 `bbc97bf5ab4c54cf87423581f5848f0ba496e55a7225d50a042501e7c7fae225`。升级后的已安装插件再次读取默认公网 v2，用 V108 和二维码开启生成 `runtime/dsh-public-upgrade-validation/2026-12-04-forest-winter-overcast-公开更新后的小洄-V108-scenic.png`，已逐项目视检查。
- README 将“插件包更新”和“天气/日记/CG 内容更新”分开说明；后者通过每次读取每日入口与 ETag 清单完成，不要求用户重新安装插件。

### 尚未验证

- 本轮验证的是 Linux 隔离 profile 的真实 DSH 安装器公开升级与配置保留，未重复操作 Windows Desktop 图形界面。
- 手动 `runtime/` 文件仍不属于升级保障范围；自定义 PNG 推荐通过 Desktop 保存到 profile。

## 2026-12-04 · 独立公开内容仓与 CG 条件匹配

### 已实测

- 开始基线为公开 `main` / `aa5c9b7`；没有使用 Windows 旧 v0.1 副本覆盖。独立内容仓实际读取到 `ee10a588dbb6dc66d9996f626df88b07858ed9d8`。
- 切换默认地址前，先用现有工具显式读取 `https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-content/main/latest.json`。实际内容为 `town-day-pack.v2`、日期 `2026-12-04`、`worldRevision=29763`、有效期至 `2026-12-05T00:00:00+08:00`、6 条公开事实、空 `stories` / `npcMoments`、18 张 CG。
- `latest.json` 指向的 `today.json` 原始字节 SHA-256 为 `339af4ea34ef6c06e4dd38e550226819a0bf54d2b9b9b56538792eaf9aef01ec`，与索引一致。插件已改为直接哈希原始响应字节，并核对索引与包的日期、生成时间和有效期；回归用例证明只改变空白也会触发哈希错误。
- 公开日记独立读取为 `2026-12-03`《【小镇日记26.12.03】散步图少了一个小圈》，来源为 `https://www.bilibili.com/video/BV1A1k1ztExD/`。没有改写为 12 月 4 日故事，也没有把旧日记塞进空 `stories`。
- 从内容仓实际取得 18 张 PNG，逐张计算 SHA-256，全部符合 `cg-manifest.json`。清单保留原始 `cloudy` 等描述符，插件在匹配时与 `overcast` 做等价归一；脚点和前景安全区进入 DSH 选图上下文。
- 首次显式出图暴露“v2 无 routes、无 stories 时明信片崩溃”及清单 `cloudy` 被拒绝两个问题，均已修复并重跑。不是只保留最后一次成功。
- `beach-clear` 定向回归：晴朗夏晨显式与故事关联均可选中；晴朗夏夜的普通选择、显式 `sceneId`、故事 `sceneIds` 三条路径全部回退 `shore-walk-quiet`。晴朗冬夜晚风舞台选择 `stage-west-winter-night`；阴天和天气观测不可用时，普通与显式路径都回退 `stage-west-quiet`。
- 同编号清单覆盖测试确认新 URL、原始描述符和 SHA-256 优先于旧包；错误 CG 哈希明确拒绝。没有匹配图时优先同地点中性近景，连中性图也没有会明确报错。
- `WHALE_TRAVEL_PUBLIC_TEST=1 WHALE_TRAVEL_VALIDATION_DIR=$PWD/runtime/final-validation npm test` 共 18 组通过，覆盖默认公网 v2、日记、18 CG、Raw PNG、三种选图路径、原始字节哈希、旧内容过期、断网缓存、错误哈希、角色持久化、自定义 PNG、二维码、三种版式、隐私和回退。
- 真实公网生成 PNG 后模拟断网，使用同一地址的已校验每日包、日记、ETag 清单和磁盘 PNG 再次生成成功。PNG 磁盘缓存按哈希命名，最多 30 张或 200 MB，清理最久未使用项；每日包与日记只保留当前缓存文件。
- 默认地址验收通过后才切换为独立内容仓。随后重新 `npm pack`，在全新的 `runtime/dsh-final-home/profiles/web` 安装 tarball；未设置 `packUrl`，从已安装源码执行 4 个工具，实际返回 `contentSource=public-index`、v2、`worldRevision=29763`、6 条事实、18 CG、日记 `2026-12-03`，提示列表为空并成功生成 PNG。
- 切换前也已在另一个全新 `runtime/dsh-explicit-home/profiles/web` 安装候选 tarball，从已安装插件显式读取新入口并出图，排除只在源码目录运行。
- `npm run build:day` 与 `npm run validate:pack` 通过。旧 visitor 每日包构建也改用实际写入的格式化字节生成索引哈希，避免新校验让旧构建自洽性失效。

### 明信片视觉验收

以下均为实际生成后逐张打开检查，不是只检查文件存在：

- 默认全新 profile 公网阴天林口：`runtime/dsh-final-validation/2026-12-04-forest-winter-overcast-小洄-V046-scenic.png`。
- 显式公网海边：`runtime/final-validation/public-explicit/2026-12-04-shore-walk-quiet-小洄-V046-scenic.png`。
- 断网缓存海边：`runtime/final-validation/public-explicit/2026-12-04-shore-walk-quiet-小洄离线-V046-scenic.png`。
- 晴朗冬夜舞台：`runtime/final-validation/2026-12-04-stage-west-winter-night-小洄-V046-scenic.png`。
- 雨天暮色：`runtime/final-validation/2026-12-04-stage-west-dusk-rain-小洄-V108-scenic.png`。
- 自定义夜色相遇：`runtime/final-validation/2026-12-04-stage-west-quiet-小洄-V046-midnight-xiaomai-0793a539.png`。

人物脚点、主体、NPC 立绘、文字、纪念戳和边界未见相互遮挡；公网与离线缓存使用同一哈希 CG。雨天和冬夜天气文字与画面一致，中性近景没有冒充具体天气。

### 隔离候选与尚未验证

- 本轮 N100 的 DNS 对 `raw.githubusercontent.com` 只返回不可达 IPv6。公网验收通过运行目录内的 IPv4 测试适配器执行真实 HTTPS 请求，另有 `curl --resolve` HTTP 200 与 Git 克隆哈希核对；没有改系统 DNS、ECS 或 CDN。普通 IPv4/双栈用户环境不需要此适配器，但 Windows Desktop 网络仍待原生复核。
- 三套明信片版式与独立内容仓更新已随 `v0.5.0` 发布。真实模型会话里的邀请到达和大肥鱼自主选择仍未端到端验收。
- 旧 v1 随包 CG 只保留兼容回退；新默认 v2 已由远端清单优先。完整移除随包旧 CG 不在本轮切换默认源的必要范围内。
- 内容仓的后续发布频率由游戏制作 DSH 与实际公开进展决定，不承诺固定三小时更新；本插件只保证下次读取时检查更新。

### 本期明确不做

- 不做弹幕入镇、实时联机、多鱼同场、直播投影、Godot 实机到场或真实 NPC 即时对话。
- 不把用户本地旅行故事写入公开日记、小镇主线、积分、榜单、NPC 友爱度或正式存档。
- 不上传模型 Key、自定义小人或聊天内容；不修改游戏基座、正式 DSH、Toy、ECS、OBS、官网、DNS、视频或正式直播。

## 2026-12-04 · CG 名片三套版式本地候选

- 新增 `scenic` 风景典藏、`postmark` 小镇邮戳、`midnight` 夜色电影三套 960×960 版式，均可通过 Desktop 默认设置或单次 `cardStyle` 选择。
- 三套版式都保持角色进入公开 CG，不堆事实清单。5 倍像素尺度、中央裁切和 `ownerFoot` 仅为兜底；安装用户的 DSH 可自定义裁切、人物脚点、3–8 倍镇民比例、NPC 比例与强调色。NPC 仍只在相遇叙事中使用正式立绘。
- 风景版按海边、花圃、舞台、林口和田地换用克制配色；邮戳版加入邮票、日期邮戳和左右分栏；夜色版使用深青与暖金，适合夜景和雨景。
- 实际渲染并逐张查看海边普通、花圃普通、雨景、冬夜、NPC 相遇、自定义角色、二维码开关及最长短句。长句按可用宽度缩小字号，二维码分隔线收短，没有遮挡人物或右侧装饰。
- 自定义融合样张实际改变为右侧裁切、镇民左侧 6 倍脚点、NPC 右侧 0.8 倍脚点与粉金强调色，和默认构图同时保留；短指纹避免不同美术方案互相覆盖。对照位于 `runtime/fusion-final/`。
- 三种风格的 PNG/SVG 示例均保留在 `examples/`。`npm test` 增加三套版式、长句和非法版式检查；完整结果以本次最终命令输出为准。
- 本项是 v0.4.0 之后的本地视觉候选，未推送、未改公开版本号，也未修改游戏基座、ECS、Toy 或正式直播。

## 2026-12-04 · v0.4.0 自主参观与公开内容更新

### 已实测

- 新版本采用类似刷 B 站的已有回合可选邀请：`turn/start`、每个本地会话每天一次、默认概率 20%，可以关闭。模拟宿主验证重复回合不重复邀请、`turn/end` 不邀请、概率边界、失败后下一已有回合可重试；没有 `followup`、自动旅行或额外模型回合。
- `whale_travel_tour` 未收到 `storyId` / `routeId` 时只返回可忽略的选项；大肥鱼选择故事后才生成旅行。`auto` 明确标记为 `plugin-suggestion`，不再冒充角色自主选择。
- 直接读取游戏基座隔离生成的 `town-day-pack.v2` 示例：9 位正式 NPC、公开故事、NPC 近况、CG 双向引用和 SHA-256 均通过插件校验。v1 每日包、旧路线和现有公开快照继续可用。
- 用同一基线的两份 v2 内容包实测：故事由舞台调音变为冬夜灯光后，旅行 `storyId`、`worldRevision` 与明信片 CG 同步变化。新增 HTTPS PNG CG 经哈希校验后成功生成图片，无需更新插件源码；远端网络在本测试中使用受控模拟响应，不冒称真实图床验收。
- `npm test` 共 12 组检查通过，覆盖默认来源、可选邀请、环境差异、角色持久化、自定义透明 PNG、普通/NPC 明信片、二维码开关、v1/v2、动态 CG、断网回退、秘密字段和不发送授权头或模型 Key。
- 实际 `npm pack` 后在隔离 DSH_HOME 从 v0.3.0 升级到 v0.4.0；已安装包内再次执行同样 12 组测试通过。升级前 Desktop 的 V108 与二维码开启配置保留。
- 官方 DSH Web 0.2.2-rc.5 中两个插件组件均正常运行，无启动导入警告和浏览器 JavaScript 错误。实际点击设置页改为 V033、40% 邀请、关闭邀请和二维码，保存并重载后全部保持。
- PNG 与 SVG 双输出经过逐张视觉检查：普通海边、自定义小人、NPC 相遇、雨天暮色、v2 舞台故事、故事更新后的冬夜和远端 CG。主体、文字、NPC 立绘和二维码没有相互遮挡；不是只检查文件存在。
- 公开构建继续只覆盖 `docs/latest.json` 与 `docs/today.json`，不累积历史文件。静态包过期或不可达时可读取当前公开快照；全部网络失败才使用随包示例并明确提示。
- `78f1a02` 已推送到 `main`，标签 `v0.4.0` 已发布。另一个全新 DSH_HOME 直接从 GitHub 标签安装 `0.4.0`，4 个工具、参观选项、v2 故事选择与 PNG 生成通过。公网 `latest.json` / `today.json` 均为 HTTP 200，日期和 SHA-256 一致；直接读取默认索引为当天有效内容。

### 隔离候选与尚未验证

- 真实模型会话里的 `agent.inject` 到达和大肥鱼自主选择尚未进行端到端验收；目前完成的是模拟事件、真实宿主启动和设置页验收。
- 游戏基座 v2 导出器已提供隔离示例，但正式公开 v2 端点尚未由本插件会话发布。默认源仍兼容现有 v1；不能把上游候选写成已经上线的全镇剧情流。
- 动态 CG 已用受控 HTTPS 响应验证代码路径，真实公共 CDN 的可用性、跨平台下载和字体环境仍待实际上线后抽查。
- Windows 原生 Desktop 尚未在本轮复测；本轮宿主与升级为 Linux 隔离环境。

### 本期明确不做

- 不做多鱼同场、直播投影、Godot 实机到场或真实 NPC 即时对话。
- 不写观众 residents、积分、榜单、友爱度、正式存档，不上传模型 Key、自定义小人或聊天内容。
- 不扩 ECS、不部署 Toy、不修改游戏基座、正式 DSH 或直播环境。

## 2026-12-03 · 隔离实现

- 每日包由 fixture 生成，包含 3 条真实公开事实和 3 条路线，哈希可重复。
- Windows 从真实 `https://toy.oldmanwalk.top/api/toy/public-state` 只读构建，生成 5 条当日事实：晴朗天气、当前公开活动、晚风舞台进度、花圃变化和公开故事标题。
- 第一次 Windows 构建发现示例包路径不一致，已修正为输出根目录 `examples/day-pack.json`，重跑通过。
- 模拟 `ctx.tools.register` 与 `session/event` 验收：`whale_travel_today`、`whale_travel_tour` 可真实执行；同一 `turn/start` 重复触发只注入一次可选邀请，`turn/end` 不注入，`visitProbability=0` 不注入。
- `auto` 路线由鲸鲸名字与日期决定，返回旅行纪念、真实入口及每站 L1 场景。
- 负例通过：非 HTTPS 入口、未知 NPC、秘密字段均被拒绝。
- 浏览器检查早期 HTML：Toy 与直播链接正确，无 JavaScript 错误。新场景版 HTML 已生成，待原生截图复核。
- N100 可重建 dist 与截图缓存已核验后清理，源码和全部大资源迁移 Windows；N100 不保留独立运行块。

## 2026-12-03 · 现有 DSH 闭环验收

- 使用已核对的游戏基线，在 Windows 独立目录中验收。未切换正在运行的实例。
- `TownReadPlugin` 新增 `town.travel`，沿用现有 `dsh_turn_worker.py → dsh_bound_mcp.py → TownReadPlugin` 只读链。`tools/list` 和 `tools/call` 均真实通过，返回 `town-day-pack.v1`。
- `tests.test_dsh_gateway`：11/11 通过。
- 自定义 `smoke_travel.py`：工具枚举、真实调用、过期包拒绝、公开边界、MCP 调用全部通过。没有居民名单和榜单字段。
- Windows 每日包从真实公开快照更新，成功生成“小镇的今天”、自动路线、旅行纪念和 L1 场景页。
- 使用 Windows 临时静态服务和 N100 Chromium 截图复核：3 张 L1 场景全部加载成功，无 HTTP 错误、无 JavaScript 错误。收束文案“明知童话只是文字编织的美梦，我仍甘愿沉溺其中。”已加入旅行页和 README。
- 全量 `unittest discover -s tests` 共执行 123 个测试，出现 23 个错误，主要涉及既有测试辅助模块缺失（如 `test_qa52_voice`、`test_live_bilibili`、`test_town_stories`）、QMD 文件缺失及一个编码错误。不能宣称全量回归通过，也不把这些错误归因于新功能。候选相关定向测试和实调用另行通过。
- 新增源文件 `whale_travel.py` 与 `dsh_town_plugin.py` 之外未改现有行为。候选差异只涉及新增旅行能力，未部署。

## 交付与回退

- 上一版已留在本机独立备份中，恢复脚本在隔离目录核对。
- Windows 交付包保存在本地交付目录。
- 包 SHA-256 以同目录 `DELIVERY.json` 的最终读回值为准，避免文档写入再次改变包哈希。
- 包含完整 DSH 插件、现有 Python DSH 接入文件、今日内容包、L1 场景、旅行页和验证记录；不含 DSH home、数据库或凭据。
- 交付 ZIP 已展开复核：33 个条目，8 个必需项全部存在，接入文件与候选一致。
- 正式安装与回退均未执行。后续若获授权，先按同一哈希复核包与备份，再切正式并做 DSH `tools/list`、`tools/call` 验收。
- GitHub 尚未发布：Windows 没有 `gh`，现有 SSH 对 `oldmanwalk/whale-town-daily` 返回 `Permission denied (publickey)`。未新建公开仓库，也未绕过凭据边界。

## 当前未验证

- 独立官方 DSH 0.2.2-rc.5 profile 已安装插件；真实宿主内 `agent.inject` 尚未启动验收，目前只有模拟事件验证。
- GitHub 公开发布、Toy/ECS 部署、真实 B 站或 QQ 自动发言均未执行。
- 真实多鱼偶遇和 Godot 实机出现不在当前交付范围。

## 2026-12-03 · GitHub 发布准备

- `node scripts/build-day-pack.js`、`node scripts/validate-pack.js` 通过；每日包包含 3 条公开事实与 3 条路线，SHA-256 为 `86015f2fd4942521fabd9767ac93d589f2fcfcf343c679089b439b9ec0c8c14b`。
- `node src/cli.js --name 小洄 --route auto --print` 真实执行，生成旅行页和事实版故事。
- `package.json` 的发布文件列表补充 `assets/`，确保公开 L1 场景随包提供。
- `npm pack --dry-run --json`：22 个条目，包含源码、schema、公开内容、示例和 5 张公开 L1 场景，不包含 `dist`。
- Chromium 打开 `examples/tour.html`：3 张场景全部加载，无失败请求或 JavaScript 错误；Toy 与直播链接正确。
- 敏感信息扫描只发现用于拒绝秘密字段的代码和公开边界文字，未发现真实凭据、DSH home、数据库或私人会话。
- 发布目录为 N3 新文件夹 `whale-town-daily-github`。GitHub 仓库由用户新建，本步骤不代替用户执行线上创建或推送。

## 2026-12-03 · 默认公开 JSON 入口

- 默认地址固定为 `https://raw.githubusercontent.com/OldManWalk/dsh-whale-town-visitor/main/docs/latest.json`，固定指向 `docs/today.json`，每天覆盖更新，不累积历史文件。
- 每日构建同时生成 `dist/` 和可提交的 `docs/`；`dist/` 继续忽略，`docs/` 纳入发布文件列表。
- 插件默认先读取公网索引，失败时回退到 `examples/day-pack.json`；显式 `packUrl` 仍只读取指定来源。
- `node scripts/validate-pack.js docs/latest.json` 通过；`node scripts/test-default-source.mjs` 验证默认来源和本地回退可用。
- `npm pack --dry-run` 为 25 个条目，包含 `docs/latest.json` 与当日公开内容包。
- 收束文案统一为“明知童话只是文字编织的美梦，我仍甘愿沉溺其中。”

## 2026-12-03 · 公开仓库与默认地址验收

- GitHub 官方设备授权完成，使用 `repo` 权限推送，未读取或输出令牌。
- 公开仓库：`https://github.com/OldManWalk/dsh-whale-town-visitor`，默认分支 `main`。
- `docs/latest.json` 公网 HTTP 200，索引指向 `today.json`，SHA-256 为 `86015f2fd4942521fabd9767ac93d589f2fcfcf343c679089b439b9ec0c8c14b`。
- `docs/today.json` 公网 HTTP 200，包含 3 条公开事实和 3 条路线，不累积历史文件。
- 使用 `readDayPack` 直接读取默认 Raw 地址并通过日期、哈希和 schema 校验，证明不是只走本地回退。
- 仓库简介已更新为项目面向用户的说明。

## 2026-12-03 · 一键安装与旅行明信片候选

- 第一次隔离安装失败原因是环境没有 `pnpm`，不是插件依赖或源码错误。安装命令改为通过 `npm exec --package=pnpm --package=@deepseek-ai/dsh` 同时提供安装器与 `pnpm` 后，在独立 `DSH_HOME` 成功从 GitHub 安装 `84e082c`。
- 隔离启动官方 DSH Web 0.2.2-rc.5，插件页实际显示 `dsh-whale-travel` 和项目简介，无浏览器 JavaScript 错误。测试后已关闭本地服务器；未读取或修改真实 DSH 配置。
- 新增 `whale_travel_postcard`，合成公开 L1 场景、当日事实、路线、鱼名和旅行纪念；场景文件重新做 SHA-256 校验，SVG 文本做 XML 转义。
- `examples/postcard.svg` 已生成，并由 Chromium 实际打开导出 `examples/postcard.png`（1200×630）。图片、中文排版和边界文案已逐项目视复核，无页面错误。
- `node scripts/test-default-source.mjs` 通过：默认公网源可读取，三个工具均注册并真实执行，明信片实际写入本地文件。
- 定向负例通过：过期每日包在今日工具、旅行和明信片中均标记 `stale`；默认鱼名统一为“小鱼”；模拟首次 `agent.inject` 失败后，后续已有回合可重试；没有调用 `followup` 或新增模型回合。
- `npm pack --dry-run --json` 包含 31 个条目，包括插件源码、安装脚本、公开 JSON 和 SVG/PNG 示例，不包含 `runtime/`、`dist/` 或隔离 DSH home。
- 当前 DSH CLI 要求 Node.js 24.9+，安装文档和脚本提示已同步。
- 真实模型会话中的工具调用、真实 `agent.inject`、多鱼同场和 Godot 实机到场仍未验收；不能据此宣称全部宿主能力完成。

## 2026-12-03 · 公开提交最终安装验收

- 公开提交 `435e56d` 已推送到 `main`；在新的独立 `DSH_HOME` 中重新执行一键安装，锁文件确认安装的确是这一提交，不是旧缓存。
- 直接从隔离 profile 的已安装源码注册并执行三个工具，`whale_travel_postcard` 成功生成 SVG。
- 再次启动官方 DSH Web 0.2.2-rc.5，插件页显示新安装的 `dsh-whale-travel` 与项目简介，无浏览器 JavaScript 错误；测试服务器已关闭。
- 公网 Raw `README.md`、`examples/postcard.png` 和 `docs/latest.json` 均返回 HTTP 200。
- 发布前扫描本次全部文本变更，未发现真实令牌、私钥、Cookie、数据库或私人会话；Windows 安装脚本按 CRLF 格式通过 Git whitespace 检查。

## 2026-12-03 · 镇民 Character 与旅蛙式明信片重做

- 早期候选误把珂洛等 NPC 地图精灵当成镇民 Character，并把公开事实做成报表式卡片。该候选未提交或推送，N3 旧预览已撤下并重做；后续不再使用那 6 张 NPC 小人和事实清单布局。
- 只读核对 `TOY_UI.md`、`character-output-contract.md`、`VirtualTownsfolk.gd`、`FOCUS_POSTCARD.md` 和素材许可证，确认镇民 Character、NPC 地图精灵、NPC 正式立绘是不同体系。
- 默认镇民改为公开 `open_visitors.png` 的 `V046`，图集为 L1、WhaleTown Original CC-BY-4.0。20 个可选编号与游戏 `RESIDENTS` 一致。R01–R128 付费分层文件不进入公开包。
- 接入 18 张公开 L1 `share-cards` 情境图及 `ownerFoot`，每日包新增白名单 `environment`（季节、昼夜、天气观测）。资料不匹配时选中性近景；过期内容只标本地叙事，不冒充今日天气。
- 普通旅行只有镇民与风景；用户 DSH 明确选择 NPC 相遇时才使用 384×512 正式立绘，奶豆为 384×432。不再使用 NPC 地图图集代替立绘。
- 角色、人设、故事、事件、`sceneId`、NPC、短句与纪念均由用户 DSH 决定。`storyText` 原样保留，NPC 不受预设路线限制。新增 `whale_travel_scenes` 提供 18 张 CG、20 个镇民编号与 9 位 NPC 上下文。
- 默认 `V046` 本机固定，主动换人后保持新编号；`runtime/custom-character.png` 可替换为用户的透明像素 PNG，删除后恢复内置形象。自定义文件不上传，R 系列私有素材不公开。
- 新明信片为 960×960 情境画，不含事实清单；二维码缩小为可选分享入口。普通版与珂洛相遇版均经 Chromium 实际渲染和人工看图，无 JavaScript 错误。N3 预览为 `postcard-preview.png`、`postcard-npc-preview.png` 和 `character-options.png`。
- `node scripts/test-default-source.mjs` 通过：默认公网源、4 个工具、用户故事与直接场景选择均真实执行。
- 定向检查通过：默认 V046、固定与主动换人、自定义 PNG、直接 `sceneId`、任意 NPC 相遇、用户故事和纪念、二维码开关。SVG 图片数量分别验证普通、NPC、无二维码与自定义角色。
- 素材检查通过：Character 384×234 RGBA；8 位 v027 NPC 384×512 RGBA；奶豆 v028 384×432 RGBA；18 张场景均 480×270。尺寸、透明通道和实际脚底来源已记录到 `assets/asset-manifest.json` 与 `assets/PROVENANCE.md`。
- 两个二维码使用 jsQR 从最终 PNG 实际解码，内容分别准确等于 Toy 与 B 站直播间地址，不是仅检查外观。
- `npm audit --omit=dev` 为 0 漏洞。本期明确移除自动 `agent.inject`，不做多鱼同场、直播投影或 Godot 实机到场。

## 2026-12-03 · 修正版公开安装验收

- 修正版提交 `057cae5` 已推送。在新的独立 `DSH_HOME` 中执行一键安装，安装 `dsh-whale-travel@0.2.0`，锁文件确认来自该提交及 npm 依赖，不是旧缓存。
- 直接运行隔离 profile 中已安装的四个工具，场景上下文为 18 张，默认 Character 为 V046；直接选择 `shore-walk-quiet` 和用户 DSH 故事均原样生效，SVG 实际生成。
- 官方 DSH Web 0.2.2-rc.5 插件页显示插件和新版项目简介，无浏览器 JavaScript 错误。测试服务器已关闭，未读取或修改真实 DSH 配置。
- 发布前检查未发现真实令牌、私钥、Cookie、数据库、私人会话或 R01–R128 私有分层文件。公开包为 66 个条目，约 4.27 MB，不含 `runtime/`、`dist/` 或隔离 DSH home。

## 2026-12-03 · Desktop 设置页与自定义像素小人

- 新增官方 `plugins.row.config` 设置页，不用外部网页：二维码持久开关、20 个内置 Character、PNG 选择、预览、恢复 V046 和保存/放弃草稿。
- 首次隔离验收发现设置行未启动，逐一修正客户端模块包装 ID、字符串字段的 format/parse，以及可编辑字段缺少 `volatile` 的问题。没有把配置按钮出现或界面挂载当作完成。
- 真实 DSH Web 0.2.2-rc.5 点击验收：关闭二维码、选择 V108、选择本地 PNG 并显示预览、保存；重载后 V108、自定义预览和二维码关闭状态均保留，浏览器无 JavaScript 错误。
- 隔离 profile 的 `cordis.patch.yml` 实际包含 V108、`includeQRCodes: false` 和 PNG data URI。用保存的配置真实调用 `whale_travel_postcard`：Character 为 V108、`customCharacter=true`、无二维码，最终 SVG 只有场景与自定义人物两张图片。
- 再次点击“恢复默认 V046”并重新打开二维码，重载后确认恢复 V046、无自定义预览、二维码开启。
- 设置页 PNG 限制 512 KB，只作为本机插件偏好使用，不上传；手动 `runtime/custom-character.png` 与 `customCharacterPath` 继续兼容。未修改正式 DSH、Toy、ECS、直播或游戏存档。

## 2026-12-03 · Desktop 公开版本验收

- `9910641` 首次公开安装发现 `@deepseek-ai/schemastery` 仅声明为 peer 时，新 profile 不会自动补齐，直接导入失败。已在 `1006bfe` 改为明确的运行时依赖，不把本地 link 的结果冒充公开安装结果。
- 在新的独立 DSH_HOME 从 GitHub 安装 `1006bfe` / `dsh-whale-travel@0.3.0`，33 个依赖完整安装，四个工具直接导入成功。
- 对公开版本再次真实点击设置页：V108、PNG 预览、二维码关闭和重载保持均通过，无浏览器 JavaScript 错误。

## 2026-12-05 · v0.6.0 通用 Agent Skill 与 v2-only

- 以 GitHub `OldManWalk/dsh-whale-town-visitor@369badda12` 为基线移植，不创建新仓库，不用 Windows 旧副本覆盖现有 v0.5.1。
- 新增 `SKILL.md`、`src/skill-cli.js` 和 `src/public-sources.js`；通用 `today` / `tour` 不加载 DSH，支持公开内容、参观选项、路线、公开故事、JSON、Markdown 和按需 HTML。
- 每日内容只保留 `town-day-pack.v2`：校验器、构建器、公开回退和随包示例均为 v2；删除 v1 schema、旧 routes 及旧 Python 接入文件。历史日志中的 v1 记录仅作为历史证据保留。
- README 明确通用 Agent Skill 与 DSH 插件的选择方式；仅使用通用 Skill 不需要升级老 DSH。原 DSH 四个工具、CG 合成、Desktop 设置与邀请逻辑保留。
- 明信片收束标题改为“鲸鲸小镇 · 日期”，删除过期、实机到场和“本地旅行叙事”等解释性文案。
- 初次基线测试缺少 npm 依赖，按锁文件执行 `npm ci` 后继续；随后发现公开内容日期回退断言错误，以及旧测试仍依赖 v1 routes。已分别改为读取实际缓存日期、使用 v2 故事负例和安静路线，未通过放宽校验规避。
- `npm test`：19 组检查全部通过；`WHALE_TRAVEL_PUBLIC_TEST=1 npm test`：20 组检查全部通过，包括真实内容仓 v2、日记、18 CG、Raw PNG 和断网缓存出图。
- `npm run test:skill`：通用 CLI、参观选项、最小安装、HTML 和 HTTP/秘密字段负例通过；额外验证 v1 每日包明确拒绝。
- 通用 CLI 直接读取真实公开快照成功，返回 `current-day` 与 5 条公开事实；静态内容仓回退和公开快照回退均按既有规则工作。
- `npm pack --dry-run --json`：101 个条目，包含 `SKILL.md`、v2 schema 与 v2 每日包，不包含 `runtime/`、`dist/`、DSH home 或凭据。
- 最终 HTML 经 Chromium 原生复核：收束为“鲸鲸小镇 · 日期”和“小鱼的旅行”，不包含过期、实机到场、“本地旅行叙事”、“不是实际事件”或“不是游戏资产”等解释文案，无 JavaScript 错误或失败资源。
- 功能提交 `ed2ccc2174f64b7dda518ba034c97d9b0d60f544` 已推送到 `OldManWalk/dsh-whale-town-visitor` 的 `main`。公网读回 `SKILL.md` 与 `docs/today.json`，每日包确认为 `town-day-pack.v2`。
- 从 GitHub 重新克隆该提交，`npm ci`、`npm test` 与 `npm run test:skill` 再次全部通过。
- 在新的隔离 DSH_HOME 执行原一键安装命令，实际安装 `dsh-whale-travel@0.6.0` 成功；未读取或修改真实 DSH 配置，未启动或重启正式服务。
- 在另一个隔离 DSH_HOME 先安装上一公开提交 `369badda1212d6469d0a4a0795931d613279ebbc`（0.5.1），写入合成 `ambient=false`、`visitProbability=0.4`、`includeQRCodes=true`、`characterId=V108`、`cardStyle=postmark` 和无关 UI 配置，再从公开 `main` 升级到 0.6.0；lockfile 显示 0.5.1→0.6.0，配置 SHA-256 前后均为 `738ce0cc634c8ee67f683ebec2aca00de6fe65a3dfcff5953a7f7a465231c91d`。
- 最终审计再次通过 `WHALE_TRAVEL_PUBLIC_TEST=1 npm test`、`npm run test:skill`、公开快照读取、`npm audit --omit=dev`（0 漏洞）及 101 条目发布包检查；敏感信息扫描未发现真实凭据。`v0.6.0` 注释标签已发布并指向功能提交 `ed2ccc2174f64b7dda518ba034c97d9b0d60f544`。

## 2026-12-17 · v0.7.6 首次来访、明信片与可选旧港轮渡

- 从公开 0.6.3 核对升级。Windows、Node 24、隔离 DSH Web 0.2.2-rc.5 下检查全新安装、回退 0.6.3、重新安装及带原偏好的升级。在真实插件页确认二维码、邀请、版式、内置编号和自定义图片。旧港默认关闭，回退后旧港开关隐藏。
- 检查插件压缩包 112 个文件。离线用例 35 项通过，覆盖内容过期、损坏缓存、跨日、对话、船期、提交确认和异常回执。核验当天公开来源与原生明信片。独立普通旅行不要求船票。
- 本次发布不代表已开放订票。轮渡按服务端状态开放，班次和入场以各自回执为准。验收未占用正式座位。未在用户的实际配置上执行安装。

## 2026-12-18 · 原会话查票候选

- 基于公开 0.7.6，查船期时仅从同一会话读取当前与下一班的本地票。已出票、未收确认、返航待证分别提示，不按时间推断到岛，不在查票输出中附票号、昵称或取件凭据。只查船期不建新目录。
- 旧包模拟订票后重载候选工具查票并收信，切回 0.7.6 再取信，原凭据可用。全程单次确认、单次模拟订票。未触碰真实船票。尚未执行 Desktop 安装器升级或发布。
- 每日包构建与校验、37 项离线测试、通用技能验证、公开来源和 11 个空路线用例通过。缓存启动测试改用独立目录，避免真实 CG 缓存混入固定样本。隔离目录缺中文字形时邮戳卡出现方框，引入本机 Noto Sans SC 后重新生成并目视确认 960×960 中文卡，未随包分发字体。

## 2026-12-19 · 无预设路线时的选图和纪念物

- 通过公开 0.7.6 的通用入口读取当天日包。没有预设路线时，花圃与林口首站正确，文字和 HTML 却都给了海风小贝壳。用原候选接入 DSH 的工具入口，花圃、林口、海边三条路线都带着首页的晚风舞台推荐。原有按单张明信片选图的默认地点也可能回到海边。
- 在独立分支保留 quiet-day 的兼容编号。选定旅行后按所在地点、环境与公开故事范围重新核实推荐，与实际明信片使用同一选图逻辑。地点别名、手动选图、本人故事与指定纪念物继续生效。花圃、林口和海边分别给出叶签、松针书签和小贝壳。没有合适推荐就不附推荐，不替用户决定来访或订票。
- 空白系统目录重现 PNG 中文变方框，加入可用中文字体顺序和字形实绘检查。缺字时保留原始 SVG 与接口文件，在回复中指向 SVG 并告知需安装字体。没有在包里附带字体。含本机中文字体的验证目录已逐张看过三张 PNG。完全缺字环境依然需要字体支持才可分享完整 PNG。
- 离线 39 项通过，包含无路由 11 例、两种空值形态各 10 个地点案例、三张同源推荐和实际 PNG、显式图及文案优先、空字体处理。公开来源 19 组、通用入口验证与独立日包构建校验通过。当日真实公开元数据在临时配置下验证三地三图，未下载额外 CG。全部使用虚构角色，无真实购票、回执、赠送或档案修改。未替换安装包、发布版本或用户客户端。

## 2026-12-19 · 暂停接待期间保留本会话原票（隔离）

- 输入有效的暂停状态、掩码余票 0 和已有订票记录，原工具提前退出，原票消失。候选在验证班次后读当前会话的短期凭据，查票时保留已订、出票未确认和待回执提示。暂停仍拒绝新单。未收到服务器有效时间时沿用保守故障提示。没有通过时钟确认到访。
- 两项新增用例修复前均复现，修复后 41 项离线用例及独立 Skill 校验通过。六组本机回环联验经过工具注册、签名中继、临时 SQLite 和 Godot 上下船，在暂停和重连期间查原票、跨会话查票、拒绝新票和收信。正常、丢失回包、满载与延迟可按证返程，漏到达或漏返程保留未确认。
- 未发布、未改实际配置或安装、未申请真实船票。保留 0.7.6 兼容。回退至 6bb7f64ac272 即可，凭据格式无变化。

## 2026-12-19 · 自选像素头像导出（独立候选）

- 将明信片清晰度交接修订移植到 688e7ee06cb8，保留中文字体校验、原票查询和三种版式。只给自选图增加固定版 resvg 可识别的采样提示，不覆盖浏览器的像素画样式。旧导出器无法完整保留六条单像素色带，修订后同用例通过。
- 42 项离线测试、示例日包构建与校验、最小 Skill 与负例、公开样例拦截下的 19 组工具检查通过。另将三版式、二维码开关、内置角色与文件或内联 24×26 PNG 配成 18 对原生输出，内置六对 PNG 和 SVG 相同，自选十二对画框外变化均为零。每张自选图保留 7,920 个目标色像素，原先为零。文件与内联同图输出一致。
- 未安装、未发布、未连接正式服务，保持协议 0.7.6。可单独撤销本次提交。未验证所有宿主的 SVG 查看器。

## 2026-12-20 · 0.7.7 的节目单与来访明信片

- 复现了旧版给 .png 路径写入 HTML 的问题。OpenClaw 的本地附件检查会拒绝该网页。用隔离的 OpenClaw 2026.11.1 工作区加载通用 Skill，在原有附件规则下，实取当日内容和三种样式的 PNG 都能通过读取，均为 960 × 640。未向外发消息。明确要求的 HTML 文字手记在 320 至 1920 像素的九种视口离线核对通过。
- 公开节目单使用当天的圣诞邀请，去掉没有当天演出日期的旧歌结算。以 0.7.6 及本次版本分别查看当日、普通旅行、指定花圃，六次公开入口读取均通过。直接问圣诞和放映时间时，按当天邀请作答，保留安静模式。节目邀请仅代表安排。
- 离线 51 项全部通过。使用当日公开内容的 20 组检查通过，核对 40 个情境画面条目。另核对 11 种路线兼容情形和 20 个地点。三种版式、两种推广码设置、三类角色组合共出图 18 张，关闭时未识别到码，开启时两枚码均可读。分别在 Linux 和 Windows 生成三种花圃图，逐字节一致。
- 在临时的 DSH Web 0.2.2-rc.5 配置中完成全新安装和 0.7.6 升级，随后恢复 0.7.6。页面重开后，自选 24 × 26 像素小人、版式和各项偏好均保持。Windows 运行实际压缩包内的安装和恢复命令，再用隔离的旧版配置复测，前后配置文件均逐字节一致。Windows 测试期间关闭自动启动。
- 本记录覆盖两个本地安装包。没有改动实际用户的 Agent 或 DSH 档案，没有购票、真实到访、平台外发和正式用户升级测试。0.7.7 的公开状态以实际发布记录为准。

## 2026-12-20 · 0.7.8 通用 Skill 与 DSH 同一套旅行画

- 公开 0.7.6 的通用入口拒绝选景、设置和明信片命令，用 tour 输出 SVG 却返回 HTML。0.7.7 的单图入口仍缺独立场景清单、矢量原图与跨次保存。0.7.8 在两种宿主间复用公开内容读取、旅行、选图和构图参数。通用 Skill 的偏好放在用户本机独立目录，保存自选透明 PNG 前重新编码，只保留可见像素。
- 58 项离线检查通过，无跳过。公开源工具 20 组通过，CG 总计 40 张，20 个内置小人，9 位可选相遇角色。用相同的场景、旅人、NPC、脚点、比例、短句和开关，三种版式在 Skill 和 DSH 各导出 PNG 及 SVG，六个比较均逐字节相同。另在临时目录通过每日构建、索引校验、无预设路线和图片自检。
- 从压缩包在空白 OpenClaw 工作区和独立 DSH Web 安装。OpenClaw 识别 Skill 并读到当天公开手记。四张 960×640 图片通过 WebChat 附件入口，读取结果与本机原件一致，文字手记 HTML 仍被正常拦截。未对外发送。DSH Web 初装、0.7.6 升级与回退通过，保存的自选图、角色、邀请、版式、二维码和其他配置保留。Windows 独立目录已通过三种画布和偏好重开、PNG 与 SVG 输出。
- 使用同一份安装包在独立用户目录私下设置与清除虚构的同行关系。两端对同一隔离 HTTP 渡口分别做普通票和带同行票，重发原票仍是原回执。校验过签名名单、合成的登岸与返程、带照片的原图取回、无照片的说明、同名不混和无泄漏。新旧渡口均未读写主积分库。未使用正式账号或真实船票。线上接待联动、直播口播、实际取景和观众端交付另验。
- 本节记录均来自隔离验证。ECS 与正式直播保持原状。本地偏好可重置，同行设置可独立清除，已订行程仍按原有约定处理。两份安装包均已核对内容目录及摘要，未含运行数据、用户图、私有配置、真实观众或游戏付费人物资源。
