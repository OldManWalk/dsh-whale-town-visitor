# 鲸鲸来访 · 项目约束

- 唯一主副本：Windows `D:\whale-town\dsh-whale-travel`；大资源、每日包和隔离 DSH home 在 `E:\WhaleTown-Isolated\WhaleTravel`。N100 只保留轻量同步副本，不运行独立闭环。
- 正式直播、游戏存档、Toy、ECS 和现有 Python DSH 只读；不得在 `E:\whale-town-live` 或正式端点做测试。
- 自主邀请只在已有 `turn/start` 里注入，禁止用 `followup` 额外唤醒或强制创建模型回合。默认概率 0.2，且可以忽略。
- 现有小镇闭环走 `dsh_turn_worker.py → dsh_bound_mcp.py → TownReadPlugin`；`town.travel` 必须保持只读，不得另建旁路服务或写正式数据。
- 不记录逐访客数据库，不写主积分、主榜、NPC 友爱度、正式存档和账户凭据。
- 不调用服务端模型，不读取或上传用户的模型 Key、B 站 Cookie、原始私信和私人日记。
- 公开内容包只使用白名单字段，禁止账户、居民名单、排行榜、原始快照、Token、Cookie、Session ID 和真实 UID。
- 场景仅使用已核实公开 L1 文件，不把 L2/L3 素材或授权不明图片放入插件。
- 一日游是公开内容驱动的本地体验，不能声称鲸鲸已在 Godot 实机出现。真实偶遇与直播投影须另立项验收。
- GitHub 公开发布已获用户本轮明确授权；Toy/ECS 部署、公开自动发言、正式 DSH 配置和正式进程重启仍需另行明确授权。
- 宣传收束使用“明知童话只是文字编织的美梦，我仍甘愿沉溺其中。”，但任何页面都必须同时说明真实公开事实与本地旅行叙事，不能用浪漫表达冒充实机事实。
- 修改后运行每日构建、工具真实执行、概率邀请、负例和 HTML 原生检查；退出码 0 不等于完成，保留未验证边界到 `VALIDATION_LOG.md`。
