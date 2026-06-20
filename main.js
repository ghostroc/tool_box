import { createSSRApp } from 'vue';
import { plugin as __plugin } from '@dcloudio/uni-h5';
import App from './App.vue';

export function createApp() {
  const app = createSSRApp(App);
  app.use(__plugin);
  return { app };
}

// Auto-mount in browser; SSR/Node.js won't execute this
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  createApp().app.mount('#app');
}
