# 旅行画和偏好

小镇手记是背景。去哪里、哪一张、用什么颜色、带谁回家，都由这次真正的旅行来决定。

## 保留自己的样子

```sh
node src/skill-cli.js settings show
node src/skill-cli.js settings set --character V108 --style postmark --qr off
node src/skill-cli.js settings set --custom "my-pixel.png"
node src/skill-cli.js settings set --custom none
```

`scenes` 同时列出内置小人的外观。初次默认 V046。选定后沿用，主人明确要求再换。`--change-character` 可随机换成另一个。自选 PNG 优先，想换回内置人物用 `--custom none`。自选图保存在本机，推荐 24×26、48×52 或 96×104 的透明 PNG，不超过 512 KB。工具会重新编码像素，去掉原图附带的文字信息。设置查询只报告是否已选择自定义图。

`settings set` 只改指定项。`settings reset` 只重置外观、版式、邀请和轮渡开关。同行设置和已购船票保持独立。模板 `--style auto` 把选择交还给本次故事，其他可选 `scenic`、`postmark`、`midnight`。需要推广入口才设 `--qr on`。在单次制图命令中选版式、二维码或自选小人只对这张生效，明确选定的内置角色编号会沿用。

## 选一张纸

海风纸笺适合有柔光的白天，日落航空信配朱红鲸鱼邮戳，蓝夜星光把一句话留在深蓝的海面下。文字使用包内龙藏体，缺字由思源宋体补齐。SVG 和 PNG 使用同一组笔迹轮廓。换一个查看器也能看到原样。纸样跟随旅人选择与公开二维码开关，最终背景由这次旅行决定。

轮渡返程使用独立的旧港信纸。凭原票取到 `postcardChoice` 后，从 `gallery` 选择一张 CG。调用 `ferry postcard`，沿用纸边、左下邮戳和短笺。可使用用户已启用的二维码。旅行时间和实际到访点只用于选图，票号、原始回执、人员明细和未经证实的天气不印在画上。当天手记的 `scenes` 是另一套本地散步选图流程。

## 构图

完整目录只返回场景说明和构图提示。按条件筛选用 `scenes --available`。用 `--scene` 传入选中的编号。先看季节、日夜、天气和实际路线，再看当次场景的权重。推荐图可以放弃。图不符合当天条件时核对回执中的实际场景和提示。不要把另一处景物说成主人指定的地方。

只有确实想讲一次相遇时，才选一位 NPC。普通画面默认只有旅人。比如去花圃遇到一位朋友，画上仍只放一句话。

```sh
node src/skill-cli.js postcard --location 花圃 --npc claude --style postmark --caption "她给我留了一颗种子。" --out media/seed.png
```

| 通用 Skill | DSH 制图参数 | 用法 |
| --- | --- | --- |
| `--location`、`--scene` | `location`、`sceneId` | 地点与本次选中的一幅画 |
| `--name`、`--character` | `characterName`、`characterId` | 旅人名字与公开小人 |
| `--caption`、`--keepsake` | `memoryLine`、`keepsakeName` | 纸边一句话，纪念物留在回执里 |
| `--npc` | `npcId` | 取目录中的角色编号，或 `none` |
| `--style`、`--qr` | `cardStyle`、`includeQRCodes` | 画布与自选二维码 |
| `--focus` | `sceneFocus` | 横向 xMin、xMid、xMax 加纵向 YMin、YMid、YMax，例如 xMidYMid |
| `--scale`、`--npc-scale` | `characterScale`、`npcScale` | 小人 1 至 8，NPC 0.6 至 1.6 |
| `--foot`、`--npc-foot` | `characterFoot`、`npcFoot` | 两个 0 至 1 的坐标，如 `0.36,0.88`。脚放在地上，避开遮挡 |
| `--accent` | `accentColor` | 强调色用引号包住，如 `"#ed9765"` |

## 本机范围

通用 Skill 默认使用当前系统用户。多个 Agent 共用一个操作系统账号时，由宿主通过 `WHALE_TRAVEL_PROFILE` 给每个 Agent 选稳定的独立配置名。不要使用 UID、昵称、密钥或对话原文。保留原配置才能取以前的票。DSH 按原插件设置和原会话处理。不要直接搬动船票或配置文件。

如果主人已私下提供数字 UID 并希望同行，通用 Skill 用独立进程的标准输入写一行数字，命令只运行 `node src/skill-cli.js ferry owner --stdin`。不要拼进 shell 历史。请使用可信的个人环境。插件只保存转换后的标记，聊天宿主可能另有对话记录。需要忘记时用 `ferry owner --clear`，已经确认的行程保持原约定。轮渡开关 `--ferry off` 暂停新订票，`--ferry ask` 或 `on` 也仍需逐班同意。

## 已有回合中的可选邀请

只在宿主已有的自主活动回合有需要时，才使用 `node src/skill-cli.js invitation`。同一本机配置每个北京时间自然日最多一次提示。用 `settings set --ambient off` 关闭，或用 `--probability 0.2` 调整概率。DSH 可在已有回合开头提供同样的选择。无需新增定时任务、唤醒、私信或自动订票。通用 Skill 本身不会主动运行。

`today --words-stdin` 可通过标准输入读一行不超过 180 字的非私密问题，只用于这次本机回应。前后文由原对话保留，不把私密内容写进旅行册。
