import { defineConfig } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';

export default defineConfig({
  plugins: [uni()],
  // Raw Vite and uni's static copier must write into the same H5 directory.
  ...(!process.env.UNI_PLATFORM || process.env.UNI_PLATFORM === 'h5'
    ? { build: { outDir: 'dist/build/h5' } }
    : {}),
  resolve: {
    alias: {
      vue: '@dcloudio/uni-h5-vue',
    },
  },
  define: {
    // Vue feature flags
    __VUE_OPTIONS_API__: true,
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
    // uni-app manifest features
    __UNI_FEATURE_WX__: false,
    __UNI_FEATURE_WXS__: false,
    __UNI_FEATURE_RPX__: true,
    __UNI_FEATURE_PROMISE__: false,
    __UNI_FEATURE_LONGPRESS__: true,
    __UNI_FEATURE_ROUTER_MODE__: '"hash"',
    // uni-app pages features
    __UNI_FEATURE_NVUE__: false,
    __UNI_FEATURE_PAGES__: true,
    __UNI_FEATURE_TABBAR__: false,
    __UNI_FEATURE_TABBAR_MIDBUTTON__: false,
    __UNI_FEATURE_TOPWINDOW__: false,
    __UNI_FEATURE_LEFTWINDOW__: false,
    __UNI_FEATURE_RIGHTWINDOW__: false,
    __UNI_FEATURE_RESPONSIVE__: false,
    __UNI_FEATURE_NAVIGATIONBAR__: false,
    __UNI_FEATURE_PULL_DOWN_REFRESH__: false,
    __UNI_FEATURE_NAVIGATIONBAR_BUTTONS__: false,
    __UNI_FEATURE_NAVIGATIONBAR_SEARCHINPUT__: false,
    __UNI_FEATURE_NAVIGATIONBAR_TRANSPARENT__: false,
    // uni-app project features
    __UNI_FEATURE_UNI_CLOUD__: false,
    __UNI_FEATURE_I18N_LOCALE__: false,
    __UNI_FEATURE_I18N_EN__: true,
    __UNI_FEATURE_I18N_ES__: true,
    __UNI_FEATURE_I18N_FR__: true,
    __UNI_FEATURE_I18N_ZH_HANS__: true,
    __UNI_FEATURE_I18N_ZH_HANT__: true,
  },
});
