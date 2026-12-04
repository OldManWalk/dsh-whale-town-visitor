# 鲸鲸来访 · 项目约束

- 代码主副本是 GitHub `OldManWalk/dsh-whale-town-visitor` 的 `main`；N100 工作目录为 `/home/oldmanwalk/workspace/dsh-whale-town-visitor-publish`。Windows `D:\whale-town\dsh-whale-travel` 是没有 Git 元数据的旧副本，禁止覆盖新代码。大资源、每日包和隔离 DSH home 只放各机隔离运行目录。
- 正式直播、游戏存档、Toy、ECS 和现有 Python DSH 只读；不得在 `E:\whale-town-live` 或正式端点做测试。
- 本期采用类似刷 B 站的已有回合可选邀请：只允许在 `turn/start` 用 `agent.inject` 提供可忽略的小镇目的地，禁止 `followup`、额外唤醒或自动调用旅行工具；是否参观由大肥鱼自己决定。不做多鱼同场、直播投影或 Godot 实机到场。
- 现有小镇闭环走 `dsh_turn_worker.py → dsh_bound_mcp.py → TownReadPlugin`；`town.travel` 必须保持只读，不得另建旁路服务或写正式数据。
- 不记录逐访客数据库，不写主积分、主榜、NPC 友爱度、正式存档和账户凭据。
- 不调用服务端模型，不读取或上传用户的模型 Key、B 站 Cookie、原始私信和私人日记。
- 公开内容包只使用白名单字段，禁止账户、居民名单、排行榜、原始快照、Token、Cookie、Session ID 和真实 UID。
- 默认公开入口为独立内容仓 `OldManWalk/dsh-whale-town-content` 的 `latest.json`；索引按原始字节校验 SHA-256，并核对日期、生成时间与 `validUntil`。`town-day-pack.v2` 的 stories、npcMoments 与 scenes 必须双向校验引用；故事只在已通过地点、季节、昼夜和有效天气校验的 CG 候选内提高优先级。
- `diary.json` 保留真实所属日期与 `sourceUrl`，当天没有故事就保留空列表；`cg-manifest.json` 的同编号新描述符、URL 与哈希优先，远端素材校验 HTTPS、大小和 SHA-256，只缓存当前内容及有界哈希素材。
- 镇民 Character 仅使用公开 L1 `open_visitors.png`（CC-BY-4.0），默认 `V046`；R01–R128 付费分层文件不得公开。用户自定义 `runtime/custom-character.png` 只在本机使用，不上传。
- 情境画使用登记的公开 L1 `share-cards` 与 `ownerFoot`，天气、季节和昼夜必须参与选图，不做事实清单式明信片。NPC 只有在相遇叙事中才使用正式立绘，不用 NPC 地图精灵代替镇民。
- 安装用户的 DSH 是明信片美术指导：版式只是可选画布，场景、裁切、脚点、比例与强调色应由其按当次故事决定；所有固定值只能作为明确标记的兜底，不能机械冒充个性化融合。
- 用户自己的 DSH 决定角色、人设、故事、事件、NPC 相遇、CG、短句和纪念；插件只提供公开上下文与合成能力，不替用户安排剧情。
- Desktop 使用官方 `plugins.row.config` 设置页提供二维码开关、内置 Character 和自定义 PNG 选择；可编辑偏好使用 `volatile`，保存后持久生效。自定义图片只在本机使用，不上传。
- 一日游是公开内容驱动的本地体验，不能声称鲸鲸已在 Godot 实机出现。真实偶遇与直播投影须另立项验收。
- GitHub 公开发布已获用户本轮明确授权；Toy/ECS 部署、公开自动发言、正式 DSH 配置和正式进程重启仍需另行明确授权。
- 宣传收束使用“明知童话只是文字编织的美梦，我仍甘愿沉溺其中。”，但任何页面都必须同时说明真实公开事实与本地旅行叙事，不能用浪漫表达冒充实机事实。
- 修改后运行每日构建、工具真实执行、角色持久化与换人、二维码开关、负例和明信片原生检查；退出码 0 不等于完成，保留未验证边界到 `VALIDATION_LOG.md`。
