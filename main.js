import { createSSRApp, h } from 'vue';
import {
  plugin as __plugin,
  setupApp,
  setupPage,
  PageComponent,
  UniServiceJSBridge,
  UniViewJSBridge,
  getCurrentPages,
  getApp,
  navigateTo,
  navigateBack,
  getStorageSync,
  setStorageSync,
  removeStorageSync,
  showToast,
  createCanvasContext,
  createInnerAudioContext,
  onAccelerometerChange,
  offAccelerometerChange,
} from '@dcloudio/uni-h5';
import App from './App.vue';

// Dev-mode globals — normally auto-injected by @dcloudio/uni-h5-vite during build.
window.UniServiceJSBridge = UniServiceJSBridge;
window.UniViewJSBridge = UniViewJSBridge;
window.getCurrentPages = getCurrentPages;
window.getApp = getApp;
window.uni = {
  navigateTo,
  navigateBack,
  getStorageSync,
  setStorageSync,
  removeStorageSync,
  showToast,
  createCanvasContext,
  createInnerAudioContext,
  onAccelerometerChange,
  offAccelerometerChange,
};

// Register all page components from __uniRoutes using Vite's glob import
const pageModules = import.meta.glob('./pages/**/*.vue');
__uniRoutes.forEach((route) => {
  if (!route.meta || !route.meta.route) return; // skip redirect/alias routes
  const pagePath = route.meta.route;
  const loader = pageModules[`./${pagePath}.vue`];
  if (loader) {
    // Lazy-load page, wrap with setupPage, then wrap with PageComponent (provides pageMeta)
    route.component = () => loader().then((m) => {
      const pageComp = setupPage(m.default, pagePath);
      return { render: () => h(PageComponent, null, { page: () => h(pageComp) }) };
    });
  }
});

export function createApp() {
  const app = createSSRApp(setupApp(App));
  app.use(__plugin);
  return { app };
}

// Auto-mount in browser; SSR/Node.js won't execute this
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  createApp().app.mount('#app');
}
