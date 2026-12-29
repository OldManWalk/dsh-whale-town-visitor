# Patch PixelFX · 旧港大乱斗

素材来自鲸鲸小镇留存的 [Patch pixelfx](https://github.com/patch-gg/pixelfx/tree/5294518ce7c72e48b6100a744596e0acf57f2826)，提交 `5294518ce7c72e48b6100a744596e0acf57f2826`。留存版本以 `VERSION` 核对。使用独立开发副本的原版 CPU 工具导出，前 15 套沿用本地留存，补充 21 套在 N100 隔离目录从相同提交导出，不带原作演员和字体。

随包保留 [LICENSE](LICENSE) 和 [NOTICE.md](NOTICE.md)。版权归 Patch、Hugo Duprez 等各自作者。原源注明 Sprite Fusion 与 Hollow Crown 的署名见 NOTICE。直播角色调用游戏本机 Character 2.0，私信离线战报使用鲸鲸小镇开放的旅人图集。所有招式与碰撞效果只播放下表原始帧图。

| 用途 | 原库 ID |
| --- | --- |
| 斩击 | `melee/double-slash` · `melee/spin-slash` · `melee/sword-slash` · `melee/claw-swipe` · `melee/dagger-flurry` · `melee/spear-sweep` · `melee/whip-crack` · `melee/heavy-cleave` |
| 护盾 | `impacts/shield-block` · `holy/divine-shield` · `scifi/force-field` · `ice/blizzard-vortex` · `arcane/portal` · `arcane/rune-circle` · `fire/fire-ring` · `holy/feather-burst` |
| 冲击 | `impacts/blunt-hit` · `impacts/ground-slam` · `melee/hammer-smash` · `lightning/thunderclap` · `ice/ice-spikes` · `arcane/star-fall` · `water/wave-crash` · `melee/uppercut` |
| 相撞与反应 | `water/splash` · `impacts/parry` · `impacts/hit-spark` · `spawn/poof` |
| 蓄势、落地与庆祝 | `impacts/heavy-landing` · `impacts/crit-hit` · `arcane/spell-charge` · `explosions/firework-burst` · `lightning/charge-up` · `lightning/zap-hit` |
| 回血 | `nature/healing-bloom` |
| 晋级与谢幕 | `pickups/collect-burst` |

在已核验的同版本开发副本中，逐一用 `node tools/render.mjs <id> --sheet --no-actor --fps 16 --seed 26 --zoom 1 --max 8` 导出。保留完整 PNG、JSON，共 36 套、1175 帧，范围均从 0 到各自 `frames - 1`。每套的原始文件校验值、尺寸、帧数和轴点在 [index.json](index.json)。从项目根运行 `python3 -m demo.fx` 复核。单场回放仅嵌入出场所需图集，特效以原落点、方向和时间轴播放，软件端仅做镜像、就位、缩放和时序裁切。
