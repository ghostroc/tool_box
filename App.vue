<template>
  <router-view />
</template>

<script setup>
import { onLaunch } from '@dcloudio/uni-app';
onLaunch(() => {});
</script>

<style>
/* Dark theme token system — black background, warm gold accents */

/* #ifdef H5 */
view { display: block; }
html, body, #app, uni-app, uni-page, uni-page-wrapper, uni-page-body { height: 100%; }
/* #endif */

/* #ifdef MP-WEIXIN */
page {
  box-sizing: border-box;
  height: 100vh;
  overflow: hidden;
}
/* #endif */

:root, page, uni-page {
  --color-bg: #121212;
  --color-bg-dark: #0a0a0a;
  --color-surface: rgba(255, 255, 255, 0.04);
  --color-border: #2a2a2a;
  --color-accent: #d4a574;
  --color-accent-dark: #b8894e;
  --color-accent-light: #f0e8d8;
  --color-text: #e8e0d5;
  --color-text-dim: #9a8e80;
  --color-text-muted: #5a5045;
  /* Keep old var names for backward compat */
  --color-felt: var(--color-bg);
  --color-felt-dark: var(--color-bg-dark);
  --color-wood: var(--color-accent);
  --color-wood-dark: var(--color-accent-dark);
  --color-wood-light: var(--color-accent-light);
  --color-card-bg: var(--color-surface);
  --color-gold: var(--color-accent);
}

html, page, uni-page, uni-app, body, #app, uni-page-body, uni-page-wrapper {
  background-color: var(--color-bg-dark);
  color: var(--color-text);
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
  margin: 0;
  padding: 0;
}
uni-page-head, uni-page-head > div, uni-tab-bar, .uni-placeholder {
  display: none !important;
  height: 0 !important;
  background: transparent !important;
}
</style>
