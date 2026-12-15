# 团子方块 · Mochi Blocks

**[在线玩](https://kxdds.github.io/mochi-blocks/)**　·　[下载离线单文件](https://github.com/kxdds/mochi-blocks/releases/latest/download/mochi-blocks.html)　·　[50 秒实机视频](https://github.com/kxdds/mochi-blocks/releases/latest/download/mochi-blocks-demo.mp4)　·　[English](README.en.md)

留好一列空位，等长条一次消掉四行。或者切到现代模式，让一只小鲸鱼游过棋盘，吃掉快要堆到顶的团子。

《团子方块》是一款中文浏览器落块游戏，支持键盘、鼠标和触屏。六套皮肤、音乐和特效都装在一个 HTML 文件里。下载后用浏览器打开，断网也能玩。

[![团子方块首页，莓莓兔在左侧记分，右侧可预览后续方块和切换皮肤](docs/media/home.webp)](https://kxdds.github.io/mochi-blocks/)

## 两种玩法

**经典模式**　在 10 × 20 的棋盘上拼满整行。每消 10 行升一级，最高 20 级。右侧预览接下来的三块，手机竖屏时显示两块。按 `C` 可以暂存或换回一块。连续消行、旋转消除和全清都有额外得分。

**现代模式**　消掉带星星的行，同色团子会一起消失。悬空团子下落后还能继续连消。集齐三颗星就会开启星愿派对，接下来五块会散开，自动填补下方的空位。

落块和消行都能积攒能量。能量满了按 `F` 或点「释放魔法」，从三张卡里选一张。想清掉顶部三层就选「鲸鲸开饭」，想在落点炸开一片花就选「樱桃派对」。要是快跟不上落速了，「冰淇淋时光」能暂停自动下落，得分还会变成三倍。

## 团子衣橱

点「切换皮肤」打开衣橱，选一张场景卡就能换装。宽屏上也可以直接点右侧的小头像。换装会保留进度和分数。试试点记分牌上的小伙伴，看看它的反应。

| 莓莓原野 · 手绘 | 布丁乐园 · 3D 软糖 | 像素星夜 · 像素 |
| :---: | :---: | :---: |
| ![莓莓兔和四行同时消除的特效](docs/media/meadow.webp) | ![布丁喵陪你拼立体软糖](docs/media/cream.webp) | ![星星企鹅与像素城堡](docs/media/pixel.webp) |
| **泡泡海湾 · 水晶** | **毛线森林 · 针织** | **竹影小筑 · 水墨** |
| ![小鲸鱼游过棋盘](docs/media/ocean.webp) | ![绒绒熊与樱桃派对](docs/media/wool.webp) | ![竹林里落下流星糖雨](docs/media/ink.webp) |

## 操作

| 动作 | 键盘 | 鼠标或触屏 |
| --- | --- | --- |
| 左右移动 | `←` `→` | 左右拖动 |
| 旋转 | `↑` 顺时针，`Z` 逆时针 | 轻点棋盘，鼠标右键反向旋转 |
| 加速下落 | `↓` | 向下慢拖或按住触屏下箭头 |
| 直接落地 | 空格 | 快速下滑 |
| 暂存或交换 | `C` | 上滑或点「暂存」 |
| 施放魔法 | `F`，再按 `1`、`2` 或 `3` | 点「释放魔法」后选卡 |
| 暂停或继续 | `P` 或 `Esc` | 点右上角的暂停或继续按钮 |
| 静音或恢复 | `M` | 点喇叭 |

两种模式分别保存进度和最高分。存档只留在当前浏览器，在线版和本地文件的记录不会同步。右上角的设置里可以关闭音乐、音效、落点提示或动画。

## 从源码运行

克隆后直接用浏览器打开 [团子方块.html](团子方块.html) 即可。重新打包和运行规则测试只需要 Node.js，仓库用 Node.js 22 验证。

```sh
git clone https://github.com/kxdds/mochi-blocks.git
cd mochi-blocks
node 开发/build.cjs
node --test 开发/tests/*.test.js
node 开发/tests/long-games.cjs
```

[游戏规则](开发/src/core.js) · [方块绘制](开发/src/tiles.js) · [动画与特效](开发/src/render.js) · [音乐与音效](开发/src/sound.js) · [开发、测试和视频制作](开发/README.md)

## 素材与许可

项目采用 [MIT 许可](LICENSE)。六幅背景和一张角色图集使用生成式图像工具创作，[提示词](开发/assets/prompts.json) 随仓库提供。游戏音乐由 Web Audio 实时合成。内嵌的 [源泉圆体](https://github.com/ButTaiwan/gensen-font) 字形子集单独依照 [SIL Open Font License 1.1](开发/assets/GenSen-OFL.txt) 分发。
