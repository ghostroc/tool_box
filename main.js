import { createSSRApp } from 'vue';
import App from './App.vue';

// #ifdef H5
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
  showModal,
  createCanvasContext,
  createInnerAudioContext,
  onAccelerometerChange,
  offAccelerometerChange,
  startAccelerometer,
  stopAccelerometer,
  createSelectorQuery,
  getSystemInfoSync,
} from '@dcloudio/uni-h5';
import { h } from 'vue';

// Dev-mode globals — normally auto-injected by @dcloudio/uni-h5-vite during build.
window.UniServiceJSBridge = UniServiceJSBridge;
window.UniViewJSBridge = UniViewJSBridge;
window.getCurrentPages = getCurrentPages;
window.getApp = getApp;
window.uni = {
  navigateTo,
  navigateBack(options = {}) {
    // Raw-Vite pages unmount on navigation, so uni's page count can be one
    // even when the Vue router still has a valid in-app history entry.
    if (getCurrentPages().length > 1) return navigateBack(options);
    const router = getApp().$router;
    if (router.options.history.state.back) router.go(-(options.delta || 1));
    else router.replace('/pages/index/index');
  },
  getStorageSync,
  setStorageSync,
  removeStorageSync,
  showToast,
  showModal,
  createCanvasContext,
  createInnerAudioContext,
  onAccelerometerChange,
  offAccelerometerChange,
  startAccelerometer,
  stopAccelerometer,
  createSelectorQuery,
  getSystemInfoSync,
};

// Register all page components from __uniRoutes using Vite's glob import
const pageModules = import.meta.glob('./pages/**/*.vue');
__uniRoutes.forEach((route) => {
  if (!route.meta || !route.meta.route) return;
  const pagePath = route.meta.route;
  const loader = pageModules[`./${pagePath}.vue`];
  if (loader) {
    route.component = () => loader().then((m) => {
      const pageComp = setupPage(m.default, pagePath);
      return { render: () => h(PageComponent, null, { page: () => h(pageComp) }) };
    });
  }
});
// #endif

export function createApp() {
  let app;
  // #ifdef H5
  app = createSSRApp(setupApp(App));
  app.use(__plugin);
  // #endif
  // #ifndef H5
  app = createSSRApp(App);
  // #endif
  return { app };
}

// #ifdef H5
// Auto-mount in browser; SSR/Node.js won't execute this
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  createApp().app.mount('#app');
}
// #endif
