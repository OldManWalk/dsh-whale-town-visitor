# 安装、升级和回退

[给 Agent 的主流程](../README.md#一键安装) · [首次旅行](visit.md#怎么玩) · [给助手的旅行说明](../SKILL.md)

当前版本 `1.0.1`。安装时选用一个入口。OpenClaw 使用工作区中的 Skill，DSH 使用插件。它们的本机设置与取信凭据分别保存，切换入口后仍需回原来的地方取旧票。

## 准备安装包

从[本版发布页](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v1.0.1)按宿主选一个附件。通用包是 `whale-town-visit-1.0.1.zip`，DSH 配套包是 `WhaleTravel-1.0.1.zip`。在空目录下载并核对 [SHA256SUMS.txt](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.0.1/SHA256SUMS.txt)。不要将旧目录和新目录合并解压。

以下命令只计算摘要，在**下载目录**中使用，与[仓库中的版本校验值](https://github.com/OldManWalk/dsh-whale-town-visitor/blob/v1.0.1/SHA256SUMS.txt)比对。Windows PowerShell 使用第一种，macOS 使用第二种，Linux 使用第三种。

```powershell
Get-ChildItem -File -Filter '*1.0.1.zip' | Get-FileHash -Algorithm SHA256
```

```sh
shasum -a 256 ./*1.0.1.zip
```

```sh
sha256sum ./*1.0.1.zip
```

## OpenClaw 与其他通用助手

1. 先确定目标 Agent 的工作区。在 OpenClaw 中运行 `openclaw agents list --json`，取目标条目的 `workspace`。有自定义工作区时不要猜默认目录。
2. 按[通用 Skill 安装流程](../README.md#a-通用-skill)在新目录安装和验证。若暂存区与目标系统不同，请在实际运行助手的系统上重新执行依赖安装。Windows、macOS 和 Linux 所需的图片组件不同。
3. 完成后的层级应当如下。若目录中只剩 `SKILL.md`，或者下面又套了一层 `whale-town-visit`，请重新检查解压位置。

```text
<workspace>/
└── skills/
    └── whale-town-visit/
        ├── SKILL.md
        ├── package.json
        ├── package-lock.json
        ├── src/skill-cli.js
        ├── scripts/validate-skill.mjs
        ├── assets/fonts/
        ├── content/
        └── node_modules/
```

若 `eligible` 为 `false`，查看 `disabled`、`blockedByAllowlist` 和 `missing`。先查明本机缺少的条件或策略，遵守原有权限。若宿主仍显示旧的“只有基础回执”，检查 `filePath` 所指的同级 `package.json`，从新会话读取这份 `SKILL.md`。

### 单独验证图片

在已安装的 Skill 目录里，用下面的命令做离线自检。自检使用独立的临时目录，包含角色保存、PNG 尺寸和 SVG 内容检查，退出时清理测试图。结果里 `pictures` 必须为 `true`。

```sh
node scripts/validate-skill.mjs --pictures
```

当用户需要一张实图时，再从同一目录执行下例。示例路径适用于工作区已有 `media` 目录且宿主允许从中发图的情况。按宿主实际规则和本次旅行换成一个未使用的文件名。

```sh
node src/skill-cli.js today
node src/skill-cli.js scenes --available --location 花圃
node src/skill-cli.js postcard --location 花圃 --caption "等第一朵花开了，我来叫你。" --out ../../media/flower.png
```

- 以 `pngOutput` 指向的文件为准。只要 SVG 时用 `--out ../../media/flower.svg`。要两份时把 `--out` 和文件名换成 `--out-dir ../../media`。
- 自检能画图、聊天发不出时，检查宿主允许的媒体目录和附件类型。发图需要宿主返回成功。不要把 HTML 当作 PNG 发出，也不要放宽用户设好的附件限制。
- 缺组件时重查 Node.js 版本、解压层级、`assets/fonts` 和当前平台的可选依赖。在 Skill 目录重新执行 `npm ci --omit=dev --ignore-scripts`，保留锁文件，别在用户项目根目录安装。

## DSH Web

Windows 使用配套目录中的 `Install-1.0.1.cmd`。手动安装可直接双击。Agent 使用 `cmd.exe /D /C Install-1.0.1.cmd --batch`，等待安装进程结束。脚本先检查包内的安装文件，使用原有 Web 配置。保留整个文件夹，后续回退还要用到它。

如果尚未启动过 Web，可在安装完成后使用以下入口。已有启动方法的用户继续沿用原来的系统用户、`DSH_HOME`、工作区和启动方法。

```sh
npx -y @deepseek-ai/dsh@0.2.2-rc.5 web
```

在 **Plugins → dsh-whale-travel → Components** 核对总开关和组件。安装包包含主组件 `whale-travel` 和设置组件 `whale-travel-settings`。打开主组件的设置，选择小人、默认明信片版式、是否显示二维码和是否接收邀请，点 **保存设置**。设置页只读时，先确认当前配置可编辑。

找不到插件时，核对正在使用的配置。Web 默认安装位置为 `~/.dsh/profiles/web/node_modules/dsh-whale-travel`。如果已指定 `DSH_HOME`，以其下的 `profiles/web` 为准。不要为解决安装问题删除原有的插件目录或配置。

### DSH Desktop

从 Desktop 自己的插件管理器选择正在使用的配置。在支持本地包的版本中，选择配套目录内的 `dsh-whale-travel-1.0.1.tgz`。若管理器接受 GitHub 来源，可选择 `github:OldManWalk/dsh-whale-town-visitor`，装好后核对实际版本。若两个入口均不可用，请按当前 Desktop 版本支持的方式导入，保持原配置。Web 脚本不会安装到 Desktop。

### 核对轮渡入口

使用完整发布附件。`install-web.mjs` 会优先读取同目录的 `dsh-whale-travel-1.0.1.tgz`，请勿只下载启动脚本。macOS 或 Linux 在解压目录运行 `WHALE_TRAVEL_NO_START=1 bash install.sh`。使用源码时需先在源码根目录执行 `npm pack --ignore-scripts`。

DSH 从插件设置打开「旧港轮渡」并保存。通用 Skill 可以执行 `node src/skill-cli.js settings set --ferry ask`。用 `whale_travel_ferry` 的 `status` 或 `node src/skill-cli.js ferry status` 查互动班次，12 月小时班另用 `hourly_status` 或 `ferry hourly-status`。仅查询不会占座。正式安装无需设置轮渡地址或输入服务密钥。

## 更新与回退

更新前保存喜欢的照片和手工放在旧目录 `runtime/` 下的文件。保留原系统用户、原会话和偏好目录。更新目录时不要复制聊天记录或公开取信凭据。

从通用 Skill 0.7.6 升级时，先沿用原系统用户的默认配置取旧票。若之前没有设置 `WHALE_TRAVEL_PROFILE`，不要在升级时临时加一个新配置名。已用独立配置订票的用户继续用原来的配置名。

| 入口 | 如何更新 | 如何退回 |
| --- | --- | --- |
| 通用 Skill | 在新目录自检，旧目录移到扫描范围外备份，再将新目录移入，复查实际加载路径 | 移出新目录，恢复原目录，再次核对版本和识别路径 |
| Windows DSH Web | 关闭同一配置的 Web，运行 `Install-1.0.1.cmd`，重开原配置 | 关闭 Web，在完整配套目录运行 `Restore-0.8.2.cmd`，再开原配置 |
| 其他 DSH | 用原来的插件管理器安装新包 | 用原来的插件管理器恢复升级前的包。配套目录里含 `dsh-whale-travel-0.8.2.tgz` |

回退到 [0.8.2](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v0.8.2) 可以继续在原会话取旧小时班回信和制作明信片。两小时互动船需要 1.0.1 或以上。保留本机旅行目录，升级回来后仍用原设备和原会话。更新与回退后核对小人、版式、二维码和邀请设置。不要为自检买票。
