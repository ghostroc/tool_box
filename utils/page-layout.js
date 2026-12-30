// Keep custom controls below WeChat's status bar and capsule menu.
export function getPageStyle() {
  let style = {};
  // #ifdef MP-WEIXIN
  const { statusBarHeight = 20 } = uni.getSystemInfoSync();
  style = {
    paddingTop: `${statusBarHeight + 44 + 16}px`,
    paddingBottom: 'calc(16px + env(safe-area-inset-bottom))',
  };
  // #endif
  return style;
}
