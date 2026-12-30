# 谍报风云词库来源

核对日期：2026-12-22。小程序运行时不访问这些网址，词语随程序打包。

## 已收录

- 原版英文规则中的 10 个明确关键词示例，译为中文。不是完整原版词库。
  https://www.scorpionmasque.com/sites/scorpionmasque.com/files/decrypto_en_rules_20sep2019.pdf
- 出版方免费补充词卡 #01（2019）：96 个词的中文译词。
  https://www.scorpionmasque.com/sites/scorpionmasque.com/files/decrypto_printplay_en_02nov2019.pdf
- 出版方免费补充词卡 #02（2020）：16 个词的中文译词。
  https://www.scorpionmasque.com/sites/scorpionmasque.com/files/decrypto_printplay-02_fr-en_29jun2020.pdf

以上公开资料合并后 121 个不同词（两套补充都有德古拉）。2026-12-22 另补入实拍可核实的原版 8 词、五周年版 6 词，见下表；核实词卡与公开译词合计 **135 个不同词**。其中免费补充包不计作原版或五周年零售牌库。除下表两条明确中文卡面外，译词由项目整理，不代表官方中文版实体卡的文案。

## 项目精选补充词

2026-12-22 更新后，内置词库共 **1308 个不同词**：135 个已核实词卡与官方公开译词、1173 个精选独有词。新增核实词中的银行、雪橇、拉链原先也在精选列表，归入核实词库后不重复计数，也不会重复抽到。

补充词由项目自行选编，保存在 `utils/decrypto-extra-words.js`，不是实体原版或五周年版词卡的转录，也不是网络上来源不明的整包词表。它们可能与实体版本碰巧重合，但不据此标为官方词。

按 20 类整理：居家用品、厨房与工具、中国餐桌、零食与饮品、节俗与民间生活、文化与传统、山河与城市、熟悉的人物与故事、动物、植物、自然、交通、城市生活、职业、玩乐、科技、想象与冒险、材料与随身物、经历与场景、抽象联想。中国元素选用常见的饺子、火锅、春运、舞龙、广场舞、高铁、故宫、孙悟空等，避免通过生僻地名、冷门人物或专业术语凑数。

运行时按完整词条精确去重，保留同一词的多个联想方向；不按字面近似合并不同概念。全部随程序打包，离线可用。词库扩充只影响之后的新局，不替换已有词卡、提示词或密码历史。

## 五周年版

出版方确认五周年版包含 440 个新词，但商品页的英文词卡下载实际仍指向 2019 免费补充包，不是五周年版词库。2026-12-21 再次核对该页面及英文词卡下载链接，仍指向 `decrypto_printplay_en_02nov2019.pdf`。因此没有把免费补充包标记为五周年词库。本轮仅将下表可核实的 6 词标为五周年词卡。

https://shop.scorpionmasque.com/products/decrypto-5th

后续可通过页面的本地导入功能录入手头实体卡，按版本命名，只保存在自己的设备。导入与切换词库不更改当前游戏的四个词。

## 规则约束

- 密码为 1～4 中三个不重复数字的有序排列，24 种组合等概率抽取。
- 每轮密码重新抽取，允许重复；不做跨轮不放回抽牌。
- 同一队四个关键词整局固定。使用同一手机时，两队词卡不重复；不同手机相互独立，不同步也不保证跨设备词卡不重复。
- 切页、切队、离开及进入后台时遮住秘密。显示控制不是设备访问权限管理。

页面使用自行绘制的界面，没有复制实体卡美术或出版方标志。

## 官方原版与五周年至少 500 词的进一步检索（2026-12-21）

目标是核对实体原版和五周年版至少 500 个不同关键词，不能以其他游戏或自选词表充数。本次再次检查：

- 原版官网：https://www.scorpionmasque.com/en/decrypto
- 五周年官网：https://www.scorpionmasque.com/en/decrypto-5th-anniversary
- 两个页面的「Download Keyword Cards」均指向已收录的 2019 免费补充 PDF；没有从这里找到两个零售版本的完整牌库。
- 原版官网 Media Kit 的 SharePoint 链接返回无法访问文档，没有访问到卡面资料。
- 搜索到的 WhoaWhoa/decrypto 的 wordlist.txt 有 1368 行、zestyping/decrypto 的 words.txt 含大量其他联想游戏常用词，但未提供足以证明其对应原版或五周年实体卡的版本、卡号或扫描出处，未当成官方词库收录。
- ZinkLu/decrypto-the-game 的说明明确词库为作者自行整理，未当成官方词库。
- 五周年商品页及媒体文章只能证明其有 440 个新词，不能证明任意网络词表就是这 440 词。

进一步核对原版英文规则 PDF 第 4 页的示例屏幕（印刷页码 6–7）：白队四词 BLACK、DRAGONFLY、COCKTAIL、SOMBRERO，黑队四词 SCORPION、BONE、SUN、DREAM。补入原先漏收的蜻蜓、骨头、太阳、梦，规则示例由 6 个增加到 10 个，官方公开译词从 117 增至 121。官方谜题册已核对，其提示词不按关键词收录。

目前未达到至少 500 个可核对的实体版关键词。没有以常用词、其他猜词游戏词表、不同译名重复计数来填补差额。拿到可核对的卡面或版本词表后，可继续按版本与出处补入；本地自定义导入仍可使用。

## 词库范围开关

词库提供「加入官方之外的词」按钮。按用户要求，当已核实词卡与公开译词不足 300 个时，无有效保存偏好的设备默认开启；目前为 135 个，因此默认开启。显式保存的 `true` / `false` 均保留，不覆盖用户主动关闭的选择。关闭时仅抽 `PUBLISHER_WORDS`，开启后抽取合并去重后的 `BUILTIN_WORDS`。

偏好写入 `decrypto_library.includeCurated`，重新打开仍保留。切换不改当前词卡、提示词或密码历史；仅下次生成词卡生效。自定义导入始终只用用户导入的词，不受此开关混入。`PUBLISHER_WORD_DECKS` / `PUBLISHER_WORDS` 沿用原代码名，现在也包含通过第三方实拍确认的实体卡词，并不表示所有词都由出版方在网站公开发布。


## 2026-12-22 实体卡照片核对

### 原版：8 词

原始评测：[Just Push Start，2019-03-19](https://www.justpushstart.com/blog/2019/03/19/decrypto-review-a-potential-codenames-killer/)。作者说明评测样品由 Coiledspring Games 提供，后四词也在正文以真实游戏示例明确列出。中文为本项目译词。

| 英文卡面 | 中文译词 | 可核对的实拍 |
| --- | --- | --- |
| BANK | 银行 | [照片 3](https://www.justpushstart.com/wp-content/uploads/2019/03/Decrypto-3-1024x768.jpg) |
| LUNCH | 午餐 | 同上 |
| HORROR | 恐怖 | 同上 |
| SLED | 雪橇 | 同上 |
| THUNDER-STORM（卡面分行） | 雷暴 | [照片 4](https://www.justpushstart.com/wp-content/uploads/2019/03/Decrypto-4-1024x768.jpg) |
| ARMY | 军队 | 同上 |
| TEXAS | 得克萨斯州 | 同上 |
| LEPRECHAUN | 爱尔兰小妖精 | 同上 |

照片中记录纸上的手写词是提示，不作为关键词收录。

### 五周年版：6 词

[Meeple Mountain，2024-02-24](https://www.meeplemountain.com/reviews/decrypto-5th-anniversary-edition/) 明确评测五周年版并说明收到评测样品。[原图](https://b1803394.assetcdn.net/2.0/1803394/wp-content/uploads/2024/02/Decrypto-1024x768.jpg?lossy=1&strip=1&webp=1)的四个窗口为下列英文；中文为本项目译词。网页图片替代文本误写成 Pepper、Threat、Relief、Waiting Room，实际卡面为 ZIPPER、THREAT、BELIEF、WAITING ROOM，以实拍为准。

| 英文卡面 | 中文译词 |
| --- | --- |
| ZIPPER | 拉链 |
| THREAT | 威胁 |
| BELIEF | 信念 |
| WAITING ROOM | 等候室 |

[搜狐转载的 Asmodee 五周年上市介绍，2023-05-16](https://www.sohu.com/a/676150318_121124835)正文明确提到随机抽到的两词，[对应双语卡面实拍](https://p9.itc.cn/q_70/images03/20230516/9a37340b54354d13b543bbcd63f77f01.jpeg)可读到：

| 英文卡面 | 卡面中文原文 |
| --- | --- |
| GIG | 现场演唱会 |
| VENDING MACHINE | 自动售货机 |

同一图其他窗口不够清楚，不根据猜读扩充。

### 玩家词表与未采用候选

- [TheJDen/decryptogame 的 english.py](https://github.com/TheJDen/decryptogame/blob/main/src/decryptogame/official_words/english.py)：424 个不同英文词，[文档](https://decryptogame.readthedocs.io/en/latest/generators/)称为官方英文词表。本次核对的原版 8 个实拍词全部命中，但这不足以证明其余词逐条来自实体卡；没有找到整表的卡号、扫描或明确逐卡转录说明。因此仍列为候选，没有将其余词标为已核实。
- 该项目[首页](https://decryptogame.readthedocs.io/en/latest/)感谢出版方并列出授权条件，条件包含不得提供正常完整的人对人或人对 AI 游戏；仓库为 GPLv3，包元数据标注却为 AGPLv3+。本项目未复制其实现或批量移植这份词表。
- [Unreal Ed 的 TTS 原模组](https://steamcommunity.com/sharedfiles/filedetails/?id=1392002002)作者明确说 877 个词不是实体游戏词，除非巧合。派生模组使用这份词表也不构成实体卡来源证明。
- 单条玩家实局文字提到 PUNK，但无可核对卡图，本轮未收录。

本轮增加 14 个实拍词后，仍未达到 500，且合计公开译词也不足 300；已实施用户指定的补充词默认开启方案。所有词库仍在本地，运行时不访问来源网站。
