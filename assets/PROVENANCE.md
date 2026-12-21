# 素材来源、署名与使用边界

本插件把**镇民 Character、NPC 正式立绘、公开情境画**分开管理。不得用 NPC 地图精灵冒充镇民，也不得把普通旅行描述成 NPC 已实际到场。

## 镇民 Character

`characters/open_visitors.png` 来自：

`release-20261122/v2/packages/assets_open/avatars/open_visitors.png`

- SHA-256：`76918ae15541214d21946eee6f24b0beeb9b48761ba04e290c5208365dd5ad61`
- 图集：384×234，16 列 × 9 行，每格 24×26，RGBA 透明背景。
- 许可：`WhaleTown Original CC-BY-4.0`，允许 `open_source_repo`。
- 署名：鲸鲸小镇（Whale Town）。
- 许可证：https://creativecommons.org/licenses/by/4.0/
- 原许可清单：`packages/assets_open/asset-license.json` 中 `avatar:open_visitors`。
- 默认 `V046`。其余 19 个候选与默认项均来自游戏 `VirtualTownsfolk.gd` 的 `RESIDENTS`：`3,8,13,18,27,33,39,46,51,56,64,72,78,83,94,98,103,108,112,121`。插件直接裁取原图集对应格，不重画人物。

`R01–R128` 的原生分层文件和 `residents-v2` 完整图集属于项目登记的 L2 `commercial_no_redist` 范围，不随本公开插件发布。用户自己的 `runtime/custom-character.png` 是本机私有替换，不进入仓库。

## 公开情境画

`scenes/` 的 18 张 WebP、由它们逐像素转换的 18 张 PNG，以及根目录用于旅行页的 5 张 WebP 来自：

`whale-town-pet-system/share-art-source/art/share-cards/`

- 场景清单：`content/share-scenes.json`。
- 母版、裁切、叠层和调色记录：`content/share-scenes-lineage.json`。
- WebP 按 `webSha256` 校验；PNG 用于本地 SVG/PNG 渲染，按 `pngFile` 与 `pngSha256` 校验；原始 Godot 母版另有 `sourceSha256`，三者不得混用。
- 许可：清单逐项登记的 `L1 project original`。
- 尺寸：480×270。
- `site / season / period / sky / fact` 用于选图，`ownerFoot` 用于镇民站位。资料不匹配时选中性近景，不把天气文字当作视觉证据。

## NPC 正式立绘

`npc-portraits/` 只在这张明信片明确讲述对应 NPC 相遇时使用，不用于默认镇民。

来源为游戏基座 `app/godot/assets/portraits/`：

| NPC | 文件与版本 | SHA-256 |
| --- | --- | --- |
| 鲸鲸 | v027/whale.png | `ef26162fdf879d61787e9824cd695a17d6e47735ac3ff39f50fa0ec461b65261` |
| 珂洛 | v027/claude.png | `85a804ab9e2f612e2ad1994bad73f3d134d64b117af1c4a152ace97e5f8c056b` |
| 小麦 | v027/xiaomai.png | `58c268ccee5cc43f3e7b7efabba1fe2d0f6a9ac46f65f7ba11c13dad98e74d91` |
| 缇缇 | v027/gpt.png | `9d612fb6e05ef7197532084d70cb2713c1fc62fc2e007c027be93e6b64d115de` |
| 月弥 | v027/kimi.png | `afeeb4e23000401eaab2ed4541c58902a4aad3b6c57c2e821f3f0a813aa678e2` |
| 米妮 | v027/doubao.png | `c825d15bd7c805b03424f514904d6a5df8c6ffaf48ac251aa564b32738eb537f` |
| 奶豆 | v028/dounai.png | `fa196c6288894f4d661727b561e2a2f723dd0f8a9e4f1f02b7fc7a05f65b96ec` |
| 小克 | v027/xiaoke.png | `9c3f707642f933aafac4b136362743756a6fd9a262b4f59eaba65bb7eee1f996` |
| 小千 | v027/xiaoqian.png | `f3a77097721971b1ef71c94b4cd307091c2e50d921ca7b61836ac97386dcd577` |

这些是来自项目内 Yunqiao 设定与审阅流程的角色立绘；v027 为 384×512，奶豆 v028 为 384×432。`v027/provenance.json` 将其标为 `portrait_only_not_animation`，因此这里只用于静态相遇插画，不当作地图动作帧或实机出场证据。用户在本次任务中明确允许游戏基座 CG 与 NPC 立绘用于插件明信片。

## 明信片字体与画面样例

- [龙藏体 Long Cang Regular](fonts/NOTICE.md) © 2018 The Long Cang Project Authors，采用 [SIL Open Font License 1.1](fonts/LongCang-OFL.txt)。原字体未修改，用于正面寄语和鲸鲸小镇邮戳。
- [Noto Serif SC Regular 2.003](fonts/NOTICE.md) © 2017-2024 Adobe，采用 [SIL Open Font License 1.1](fonts/OFL.txt)。原文件随包保存，绘图时在进程内加载。不会安装到系统。
- 冬日样张来自鲸鲸小镇 L1 公开场景，均配公开旅人 V046。花圃雪边、花圃晚霞、海湾蓝调分别对应 `postcard-winter-cg-garden-snow-borders`、`postcard-winter-cg-garden-thaw-sunset`、`postcard-winter-cg-bay-winter-blue`。林间夜色对应 `woods-winter-night`。邮戳轮廓沿用《鲸鲸小镇·拆开今天》的鲸鱼图案。仅展示虚构构图示例。
- 场景与公开旅人署名为鲸鲸小镇（Whale Town）。公开旅人素材沿用 WhaleTown Original CC-BY-4.0。

## 不包含的内容

- 不包含 R01–R128 付费分层文件、Live2D、L2 猫素材或 L3 素材。
- 不包含用户账户、私人衣柜、私人 Character、模型 Key、Cookie 或原始会话。
- 不把代码的 MIT 许可证误写成所有第三方素材的统一授权；各项素材按上述清单分别署名与使用。
