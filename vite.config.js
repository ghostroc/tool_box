import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';

export default defineConfig({
  plugins: [uni()],
  resolve: {
    alias: {
      vue: '@dcloudio/uni-h5-vue',
    },
  },
  define: {
    __UNI_FEATURE_UNI_CLOUD__: false,
    __UNI_FEATURE_ROUTER__: true,
    __UNI_FEATURE_PAGES_JSON__: true,
    __UNI_FEATURE_I18N__: false,
    __UNI_FEATURE_I18N_LEGACY__: false,
    __UNI_FEATURE_PULL_DOWN_REFRESH__: false,
    __UNI_FEATURE_MULTI_PLATFORM_ROUTER__: false,
    __UNI_FEATURE_VIRTUAL_HOST__: false,
  },
});
