# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

多端工具箱 — a multi-platform toolbox app (iOS, Android, WeChat Mini Program, H5) built with uni-app (Vue 3 Composition API + `<script setup>`) and uni-ui. All data is stored locally on device via `uni.storage`, no server required.

V1 features: Dice (骰子), Spinning Wheel (转盘), Player Tools (玩家工具: draw/group/sort).
Visual style: warm board game (暖色桌游风) — felt green background, wood textures, gold accents.

## Dev Commands

```bash
# H5 dev server (browser)
UNI_INPUT_DIR=$(pwd) npx vite --host

# Build for production
UNI_INPUT_DIR=$(pwd) npx vite build     # H5
UNI_INPUT_DIR=$(pwd) uni build -p mp-weixin  # WeChat Mini Program
```

After changing `vite.config.js` or `index.html`, you **must** clear Vite's pre-bundle cache:
```bash
rm -rf node_modules/.vite
```

## Critical Architecture: Raw Vite (not uni-app CLI)

This project runs `npx vite` directly instead of the standard `npx uni-app` CLI. This bypasses the CLI's code generation step, requiring manual compensation in three files:

### 1. `index.html` — Injects `__uniConfig` and `__uniRoutes` globals

The uni-app H5 framework (`@dcloudio/uni-h5`) expects these globals BEFORE `main.js` loads. They are injected via an inline `<script>` (not `type="module"`, so it runs synchronously):

- `window.__uniConfig` — router config (`base`, `mode`, `strict`), `globalStyle`, `tabBar`, `pages` array
- `window.__uniRoutes` — route objects `{ path, meta }`, plus a `{ path: '/', redirect: '...' }` entry for the root URL

**When adding a page**, update the `pages` array and both globals in `index.html`.

### 2. `main.js` — Page registration via `import.meta.glob` + `PageComponent`

Pages must be wrapped in `PageComponent` (provides `pageMeta` context via `provide/inject`) and `setupPage` (adds uni-app lifecycle hooks). The pattern:

```js
import { setupPage, PageComponent } from '@dcloudio/uni-h5';

const pageModules = import.meta.glob('./pages/**/*.vue');
__uniRoutes.forEach((route) => {
  if (!route.meta?.route) return;
  const loader = pageModules[`./${route.meta.route}.vue`];
  if (loader) {
    route.component = () => loader().then((m) => {
      const pageComp = setupPage(m.default, route.meta.route);
      return { render: () => h(PageComponent, null, { page: () => h(pageComp) }) };
    });
  }
});
```

Vite compiles `import.meta.glob` statically — new `.vue` files under `pages/` are auto-discovered.

### 3. `vite.config.js` — Complete `__UNI_FEATURE_*` and `__VUE_*` define flags

The `define` section must contain ALL feature flags expected by `@dcloudio/uni-h5`. The canonical list is in `node_modules/@dcloudio/uni-cli-shared/dist/vite/features.js`. Do NOT add ad-hoc flags — use that file as reference.

Key flag: `__UNI_FEATURE_PAGES__: true` enables the multi-page router system.

### 4. `main.js` — `UniServiceJSBridge` / `UniViewJSBridge` globals

These bridge objects are auto-injected by `@dcloudio/uni-h5-vite` during **build** only (inject plugin has `apply: 'build'`). During **dev**, they must be manually imported from `@dcloudio/uni-h5` and set on `window`. Without them, any `uni.xxx` API call (storage, navigation, etc.) throws `ReferenceError: UniServiceJSBridge is not defined`.

### 5. `index.html` — `__uniConfig` completeness

The framework accesses these `__uniConfig` properties unconditionally (no fallback):
- `nvue['flex-direction']` — used by `updateCurPageAttrs` on every page show
- `themeConfig` — passed to `normalizeStyles` on page init
- `router` — base/mode/strict/assets for vue-router setup

Missing any of these causes a TypeError during page mount.

## Key Dependencies

- `@dcloudio/uni-h5-vue` — DCloud's Vue 3 fork (aliased as `vue` in Vite config)
- `@dcloudio/uni-h5` — H5 runtime with vue-router based page system
- `@dcloudio/vite-plugin-uni` — main build plugin (handles pre-processing, easycom, resolve aliases)
- `@dcloudio/uni-ui` — component library, auto-imported via `pages.json` easycom

## File Roles (non-obvious)

| File | Role |
|------|------|
| `pages.json` | Declarative page routing. Read by the plugin at config time, NOT imported by app code. Also configures easycom, globalStyle, tabBar. |
| `main.js` | Must export `createApp()` returning `{ app }`. The framework wraps this for SSR. Auto-mount in browser via `typeof window` check. |
| `App.vue` | Root component. Must have `<router-view />` in template. Defines CSS custom properties for the warm board game theme. |
| `utils/storage.js` | Wraps `uni.getStorageSync/setStorageSync` with `toolbox_` prefix. Use `load(key, fallback)` / `save(key, value)`. |
| `utils/sound.js` | Manages `uni.createInnerAudioContext` instances for dice shake and wheel tick. Original PCM WAV sound effects live at `static/sounds/`; regenerate with `python3 scripts/generate-sounds.py`. |

## Component Tree (H5)

```
App.vue (<router-view>)
  └─ PageComponent (provide pageMeta, renders PageHead + PageBody)
       └─ PageBody (scroll container, pull-down-refresh)
            └─ page.vue (wrapped by setupPage, injects pageMeta)
```

## Data Flow

- Home page (`pages/index/index.vue`) reads `tool_order` from storage, sorts tools by `useCount * 0.7 + recency * 0.3`
- Dice combo stored as `dice_current: { dice: [{ id, count }] }`; library as `dice_library`
- Wheel state stored as `wheel_current: { options: [{ text, color }] }`; history as `wheel_history: [{ result, options, time }]` (max 5)
- All keys use `toolbox_` prefix, handled by `utils/storage.js`

## Duplicate Files Warning

The project has source files at both root level and `src/`. The Vite root is the project root (where `index.html` lives), so **root-level files are authoritative**. Only edit the root source. `src/` is an ignored legacy copy and is no longer hard-linked to the root.

`src/index.html` was deleted to avoid dual entry-point conflicts — do NOT recreate it.

## 行为准则

**Think Before Coding (先思考再写代码)**
- 禁止默认不问就开工或隐藏疑惑
- 有多个实现方案时，必须逐一列出并说明利弊，不在后台盲目选择
- 不确定时先用 AskUserQuestion 澄清，而非猜测后直接实施

**Simplicity First (极简至上)**
- 禁止过早优化、写超出需求的代码、为单次使用创建过度抽象
- 确保每行代码直击痛点。自问："资深工程师会觉得这过于复杂吗？"
- YAGNI：不需要的配置项、工具函数、抽象层一律不写

**Surgical Changes (外科手术式修改)**
- 禁止顺手"改善"或格式化项目内其他完好的相邻代码
- 只修改请求涉及的文件，清理自己产生的新无用引用（如残留 imports）
- 不随意删除无关联的既有代码

**Goal-Driven Execution (目标驱动执行)**
- 模糊任务（如"修复此 Bug"）必须先转为可验证目标（如"写重现测试 → 让测试通过"）
- 不通过追加新功能来掩盖问题
- 修改后验证：页面能渲染、控制台无新增错误
