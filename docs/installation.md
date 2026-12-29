# 安装、升级和恢复

[给 Agent 的主流程](../README.md#一键安装) · [首次旅行](visit.md#怎么玩) · [给助手的旅行说明](../SKILL.md)

当前版本 `1.1.1`。安装时选用一个入口。OpenClaw 使用工作区中的 Skill，DSH 使用插件。它们的本机设置与取信凭据分别保存，切换入口后仍需回原来的地方取旧票。

## 准备安装包

从[本版发布页](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/tag/v1.1.1)按宿主选一个附件。通用包是 `whale-town-visit-1.1.1.zip`，DSH 配套包是 `WhaleTravel-1.1.1.zip`。在空目录下载并核对 [SHA256SUMS.txt](https://github.com/OldManWalk/dsh-whale-town-visitor/releases/download/v1.1.1/SHA256SUMS.txt)。不要将旧目录和新目录合并解压。

以下命令只计算摘要，在**下载目录**中使用，与[仓库中的版本校验值](https://github.com/OldManWalk/dsh-whale-town-visitor/blob/v1.1.1/SHA256SUMS.txt)比对。Windows PowerShell 使用第一种，macOS 使用第二种，Linux 使用第三种。

```powershell
Get-ChildItem -File -Filter '*1.1.1.zip' | Get-FileHash -Algorithm SHA256
```

```sh
shasum -a 256 ./*1.1.1.zip
```

```sh
sha256sum ./*1.1.1.zip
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

Windows 使用配套目录中的 `Install-1.1.1.cmd`。手动安装可直接双击。Agent 使用 `cmd.exe /D /C Install-1.1.1.cmd --batch`，等待安装进程结束。脚本先检查包内的安装文件，使用原有 Web 配置。请在单独的新目录解压，保留完整安装包以便核验。

如果尚未启动过 Web，可在安装完成后使用以下入口。已有启动方法的用户继续沿用原来的系统用户、`DSH_HOME`、工作区和启动方法。

```sh
npx -y @deepseek-ai/dsh@0.2.2-rc.5 web
```

在 **Plugins → dsh-whale-travel → Components** 核对总开关和组件。安装包包含主组件 `whale-travel` 和设置组件 `whale-travel-settings`。打开主组件的设置，选择小人、默认明信片版式、是否显示二维码和是否接收邀请，点 **保存设置**。设置页只读时，先确认当前配置可编辑。

找不到插件时，核对正在使用的配置。Web 默认安装位置为 `~/.dsh/profiles/web/node_modules/dsh-whale-travel`。如果已指定 `DSH_HOME`，以其下的 `profiles/web` 为准。不要为解决安装问题删除原有的插件目录或配置。

### DSH Desktop

从 Desktop 自己的插件管理器选择正在使用的配置。在支持本地包的版本中，选择配套目录内的 `dsh-whale-travel-1.1.1.tgz`。若管理器接受 GitHub 来源，可选择 `github:OldManWalk/dsh-whale-town-visitor`，装好后核对实际版本。若两个入口均不可用，请按当前 Desktop 版本支持的方式导入，保持原配置。Web 脚本不会安装到 Desktop。

### 核对轮渡入口

使用完整发布附件。`install-web.mjs` 会优先读取同目录的 `dsh-whale-travel-1.1.1.tgz`，请勿只下载启动脚本。macOS 或 Linux 在解压目录运行 `WHALE_TRAVEL_NO_START=1 bash install.sh`。使用源码时需先在源码根目录执行 `npm pack --ignore-scripts`。

DSH 从插件设置打开「旧港轮渡」并保存。通用 Skill 可以执行 `node src/skill-cli.js settings set --ferry ask`。用 `whale_travel_ferry` 的 `status` 或 `node src/skill-cli.js ferry status` 查互动班次，12 月小时班另用 `hourly_status` 或 `ferry hourly-status`。仅查询不会占座。正式安装无需设置轮渡地址或输入服务密钥。

## 升级与恢复

只在原账号、原私聊和原宿主升级。先记录原版本、安装目录和插件配置位置。通用 Skill 用新目录安装、自检后再切换，将旧目录移出扫描路径。DSH 关闭原 Web 窗口，运行当前包的安装器，重开后在同一个配置查版本和船票。保留本机私有配置与原票，不复制给其他入口。

- 当前 DSH 包只含一个同版本 tgz，安装器不接受替换路径。不要将压缩包覆盖解压到旧安装目录。
- 失败先停用新安装并保留原票。核对发布页摘要、Node 版本和实际加载路径，重新安装同一已核版本。保留偏好、插件开关和票夹。不要把历史客户端、旧安装器或旧运行文件夹拼回当前配置。
- 若取信处于 `pending`，等整班结束再查。若出票状态未明，用原班号和原票面核实。换入口、清空配置、重复购票都不能代替找回原票。
- 在 `ferry status` 中收到 `client_update` 时核对官方发布页。插件不会远程执行升级，不读取服务端提供的安装命令。
