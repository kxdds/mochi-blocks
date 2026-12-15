# 团子方块

双击上一级目录里的 [团子方块.html](../团子方块.html) 就能玩。整个游戏都在这一份文件中，可以单独复制到另一台电脑。没有联网请求、账号、插件或服务器依赖。

## 操作

| 动作 | 键盘 | 触屏 |
| --- | --- | --- |
| 移动 | ← → 或 A D | 左右拖动或长按方向键 |
| 顺时针旋转 | ↑ 或 X 或 W | 轻点棋盘或旋转键 |
| 逆时针旋转 | Z 或鼠标右键 | 轻点三次 |
| 加速下落 | ↓ 或 S | 按住下箭头 |
| 直落 | 空格 | 快速下滑或粉色直落键 |
| 暂存 | C 或 Shift | 上滑或点暂存框 |
| 暂停、继续 | P 或 Esc | 右上角暂停或播放键 |
| 释放魔法 | F，数字 1 到 3 选卡 | 点满能量的魔法按钮 |
| 静音、恢复 | M | 点喇叭 |

经典模式每消 10 行升一级，最高 20 级。一次消掉多行、连续消行、背靠背四消、旋转消除和全清都能加分。每轮采用打乱的七种方块，触底后有短暂移动时间。

现代模式中，每三块有一块带星星。消除星星所在行会连带消除同色团子。悬空团子会分列下落，可以再触发消行。落块和消行都可蓄能，能量满时可以随时三选一。集齐三颗星会开启五块的星愿派对，每格独立落下，落点提示也会随之分开。派对结束后重新集星。

| 魔法 | 效果 |
| --- | --- |
| 流星糖雨 | 补齐底部两行并消除 |
| 鲸鲸开饭 | 吃掉最上面的三层 |
| 樱桃派对 | 当前和接下来两块变成落地开花的小樱桃 |
| 冰淇淋时光 | 六块内停止自动下落，获得三倍分数 |
| 极光列车 | 当前和接下来三块变成带星星的长条 |
| 彩虹泡泡 | 消除数量最多的两种颜色 |

点击「切换皮肤」查看并选择场景。宽屏上还能点小头像直接换装。两种玩法各自保存对局和最高分。存档保存在当前浏览器的本地存储中。禁用存储、清除数据、换浏览器或移动 HTML 文件后，原存档可能无法读取。

## 开发和验证

在本目录运行以下命令。重新打包和规则测试只需要 Node.js。成品运行不需要 Node.js。

```sh
node build.cjs
node --test tests/*.test.js
node tests/long-games.cjs
```

在有 Chrome 和 Playwright 的环境中可用 `node tests/browser.cjs` 验证离线文件、输入、存档、全部皮肤与魔法。可用第一个参数指定已安装的 Playwright 包路径。截图写入 `output/playwright`。用 `node preview.cjs` 可临时在本机 21636 端口预览同一文件。

macOS 可单独用本机 WebKit 验证，测试程序使用无持久化存储的独立视图。

```sh
mkdir -p output/playwright
xcrun swiftc -swift-version 6 tests/webkit.swift -o output/webkit-test
output/webkit-test ../团子方块.html output/playwright/mac-webkit.png
```

## 实机介绍视频

[下载 50 秒成片](https://github.com/kxdds/mochi-blocks/releases/latest/download/mochi-blocks-demo.mp4)。视频为 1920×1080、60 帧每秒的 H.264，含 48 kHz AAC 立体声和十个章节。支持章节的播放器可以直接跳到任一段魔法演示。

镜头来自离线网页。经典模式从空棋盘开始，连续四消三次，中途切换两次皮肤。现代模式由多局精彩片段组成。开局堆叠有快放，施法有慢放。片头、片尾和配乐单独制作。游戏音效按回放帧记录，再与音乐混合。录制脚本在临时浏览器页面中运行，不改动游戏和玩家存档。

复做需要 Node.js、Playwright、Chrome、FFmpeg、FFprobe 和装有 NumPy 的 Python 3。从本目录执行下面的命令。若 Playwright 安装在别处，可用环境变量 `PLAYWRIGHT_PATH` 指向该包的目录。

```sh
cd 演示
mkdir -p ../output/intro
node record.cjs ../output/intro master
python3 score.py ../output/intro/master.json
node finish.cjs ../output/intro ../output/intro/团子方块-实机演示.mp4
```

`runs.json` 保存开局种子和操作，`edit.cjs` 编排镜头。用 `node record.cjs ../output/intro dry` 可单独检查落块、消行和全清结果。把 `dry` 改为 `proof` 可抽查关键帧。`finish.cjs` 会核对编码、时长、章节与完整解码，并保留已有的同名成片。

## 素材

六幅场景和一张角色图集用内置 image_gen 生成，已转成 WebP。原始提示词及对应文件名见 [assets/prompts.json](assets/prompts.json)。标志、图标和魔法插画为项目内的 SVG 或 Canvas 图形。立体方块通过圆角实体的射线求交与法线光照绘制。音乐和音效由本机 Web Audio 合成。

离线内嵌字体为 [GenSen Rounded 源泉圆体](https://github.com/ButTaiwan/gensen-font) 的字形子集，原始文件为 GenSenRounded2TC-H.otf。[SIL Open Font License](assets/GenSen-OFL.txt) 同时包含在成品中。修改文字需要补充字形时，可使用装有 FontTools 和 Brotli 的 Python 运行 `python3 glyphs.py /path/to/GenSenRounded2TC-H.otf` 后再打包。
