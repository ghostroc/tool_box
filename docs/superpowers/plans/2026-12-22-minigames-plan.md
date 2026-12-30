# 小游戏改进 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 修复换局交互，区分扫雷尺寸，为打砖块增加特殊砖与接取道具。
**Architecture:** 各游戏独立逻辑模块和页面；原有本地存档兼容。并行修改各自文件，集中页面验收。
**Tech Stack:** Vue 3、uni-app、Canvas、Node test。
**Spec:** `docs/superpowers/specs/2026-12-22-minigames-design.md`

## Global Constraints

离线运行；只改根目录源文件；不覆盖无关改动；本次不提交代码。替换进行中游戏必须先显示确认。

## Review Focus

- 取消确认或离开页面不替换存档。
- 扫雷不同尺寸的边界、首点与数字快开正确。
- 旧 9×9 扫雷档与原打砖块档可继续。
- 爆破连锁不重复计分或掉落，最后一砖能过关。
- 道具暂停不消耗时间、恢复效果有限期、手机挡板不出界。

### Task 1: 数独换题确认

Files: `pages/sudoku/index.vue`, `tests/sudoku.test.cjs`。
- [x] 添加不依赖原生弹窗的失败测试：取消完整保留、确认切换难度、换同难度、后台取消。
- [x] 实现 pendingDifficulty、confirmNewGame、cancelNewGame 与页面内确认层。
- [x] 运行 `node --test tests/sudoku.test.cjs`，实际页面复现并验证新流程。

### Task 2: 扫雷尺寸

Files: `utils/minesweeper.js`, `pages/minesweeper/index.vue`, `tests/minesweeper.test.cjs`。
- [x] 先补动态尺寸、旧档恢复及确认流程失败测试。
- [x] 动态行列引擎、3 档规格和可滑动棋盘；旧档保持原规格。
- [x] 运行专项测试，实际切换三档并检查手机滚动与点击。

### Task 3: 打砖块特殊玩法

Files: `utils/breakout.js`, `utils/breakout-renderer.js`, `pages/breakout/index.vue`, `tests/breakout.test.cjs`。
- [x] 添加连锁、道具接取/过期/暂停、存档恢复和页面确认失败测试。
- [x] 统一伤害队列、爆破砖、宽板和慢速效果，画布符号、掉落物和效果提示。
- [x] 运行专项测试，核对页面与同种子重开。

### Task 4: 集成验证

Files: `README.md`, `outputs/games/`。
- [x] 独立审查三项变更并处理发现。
- [x] `npm test`, `npm run build:h5`, `npm run build:mp-weixin` 全部通过。
- [x] 保存页面截图，检查控制台与本地保存，更新说明并交付。

验收记录：数独确认取消保留原题、确认切困难、同难度换题均在手机宽度页面验证；扫雷三档81/144/256格、单格30px、大图横向滚动与重载恢复已核对；打砖块已试玩挡板移动、发球、碰撞计分和新局确认，最终留在3命新局待发球。`npm test` 77/77，H5和微信小程序构建均成功，控制台无新增错误。独立审查指出的旋转时场底球导致存档失效问题已修复并加入先失败后通过的回归。
