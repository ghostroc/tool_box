<template>
  <router-view />
</template>

<script setup>
import { onLaunch } from '@dcloudio/uni-app';
onLaunch(() => {});
</script>

<style>
/* :root ensures CSS variables are inherited everywhere (uni-app H5 uses <uni-page>, not <page>) */
:root, page, uni-page {
  --color-felt: #3e5c3e;
  --color-felt-dark: #2d4a2d;
  --color-wood: #c4a97d;
  --color-wood-dark: #a08060;
  --color-wood-light: #f5e6d3;
  --color-text: #f5e6d3;
  --color-text-dim: #b89b7b;
  --color-text-muted: #8b7b6b;
  --color-card-bg: rgba(255, 255, 255, 0.06);
  --color-border: #5c4332;
  --color-gold: #c4a97d;
}

page, uni-page, body {
  background-color: var(--color-felt);
  color: var(--color-text);
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
  margin: 0;
  padding: 0;
}
</style>
