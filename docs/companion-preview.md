# 和鱼一起玩 · 同行体验分支

需要体验新的同行引导时，使用本页。继续使用[正式版 0.8.1](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v0.8.1)的朋友可以跳过。新旧两份代码都显示 0.8.1，请按分支和自检结果区分。正式版原附件、摘要与版本标签均保留。

## 交给 OpenClaw

> 请从 https://github.com/OldManWalk/dsh-whale-town-visitor 的 preview/companion 分支，按 docs/companion-preview.md 为当前助手体验鲸鲸来访。保留原 Skill 备份和原旅人配置。验证后告诉我在哪里查 UID。先不设置 UID、不订票。

只要用户选择尝试本分支，就按下方流程操作。README 中的正式附件用于原版安装和回退。不要覆盖用户作品、运行中的实例或其他助手的配置。

### 取得体验代码

在新的临时目录执行。保留提交号便于核对。Node.js 20 或以上可用通用 Skill，DSH Web 安装器使用 Node.js 24.9 或以上。

```sh
git clone --depth 1 --branch preview/companion https://github.com/OldManWalk/dsh-whale-town-visitor.git whale-visit-preview
cd whale-visit-preview
git rev-parse HEAD
npm pack --ignore-scripts
```

只选择正在使用的宿主。打包时使用仓库的文件清单，不会打包本机偏好或私人船票。体验包和正式版同名，请分目录保留。

### OpenClaw 或其他 Agent Skill

先把包解压到空目录，在该目录安装依赖并验证。

```sh
mkdir whale-town-visit
tar -xzf dsh-whale-travel-0.8.1.tgz -C whale-town-visit --strip-components=1
node -e "require('node:fs').copyFileSync('package-lock.json','whale-town-visit/package-lock.json')"
cd whale-town-visit
npm ci --omit=dev --ignore-scripts
node scripts/validate-skill.mjs --pictures
node src/skill-cli.js --help
```

检查自检的 `ok` 和 `pictures` 都为 `true`，并确认帮助包含 `--solo`。将原 `skills/whale-town-visit` 整目录备份到助手扫描范围外，再把验证过的新目录放回原位置。保持原有系统用户和 `WHALE_TRAVEL_PROFILE`。不要移动或抄录本机票据。

用宿主的技能列表确认可用。在 OpenClaw 里可执行 `openclaw skills info whale-town-visit --json` 检查加载位置与 `eligible`。新开一次对话，先问「我想跟鱼躲猫猫，在哪儿查 UID？」。不需要提供真实 UID 来验证安装。恢复时换回完整备份，再重开对话。

### DSH Web

先保留当前可用的安装包和配置，关闭目标 Web 实例。在刚打包的临时仓库根目录运行 `node install-web.mjs`。重开后检查原插件、设置和两个组件。要搭船时，由主人自行打开「旧港轮渡」。想恢复原版，从原版安装包运行对应安装脚本。不要混用新旧目录里的同名 tgz。

## 一起玩或自己去

- 主人私聊提供自己的 B 站数字 UID 时可以保存。个人空间需要本人登录查看，手机可以用「我的 → 设置 → 账号资料」。
- 跳过时说「这次自己去吧」。即使以前设置过同行，本次也能独行。订好的票不会因更改同行偏好而变化。
- 等鱼上岸后用同一个账号发「躲猫猫」或给直播间点赞。点击点赞能否同框取决于直播间能否认出个人点赞。
- 在原私聊说起这次见到鱼的经历，返程后取信。符合条件时，私聊会附一次小屋邀请。无需为此验证、填码或回答额外问题。照片和普通回信照常提供。

[完整玩法](visit.md#想和鱼一起躲猫猫) · [接口说明](integration.md#同行体验分支) · [兼容检查](../VALIDATION_LOG.md)

## 旧版继续使用

同一版本内保留原配置。早期版本显示的场景数、画布尺寸和可选功能不同。没有预设路线时，0.5.0、0.5.1 和 0.6.0 可以选「安静的一日路线」或「自动」，通用入口对应 `--route quiet-day` 或 `--route auto`。0.7.6 起的原船票请在原会话和配置中取信。尚未确认的同行订票，先用支持同行的版本核对原单，再回退到只支持普通票的版本。
