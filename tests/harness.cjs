const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parse, compileScript } = require('@vue/compiler-sfc');
const { transformSync } = require('esbuild');
const vue = require('vue');

// Run real SFC setup logic with only the device and clock boundaries replaced.
function harness(seed = {}) {
  const hooks = { mounted: [], unmounted: [], show: [], hide: [] };
  const storage = new Map(Object.entries(seed).map(([k, v]) => ['toolbox_' + k, JSON.stringify(v)]));
  const timers = new Map();
  const audio = [];
  const listeners = new Set();
  let now = 10000;
  let nextId = 0;
  const schedule = (fn, ms, repeat = false) => {
    const id = ++nextId;
    timers.set(id, { fn, at: now + ms, ms, repeat });
    return id;
  };
  const uni = {
    getStorageSync: key => storage.get(key) ?? '',
    setStorageSync: (key, value) => storage.set(key, value),
    removeStorageSync: key => storage.delete(key),
    navigateBack() {}, navigateTo() {}, showToast() {},
    getSystemInfoSync: () => ({ windowWidth: 390, pixelRatio: 2 }),
    onAccelerometerChange: fn => listeners.add(fn),
    offAccelerometerChange: fn => listeners.delete(fn),
    startAccelerometer() {}, stopAccelerometer() {},
    createInnerAudioContext() {
      const item = { plays: [], stop() {}, seek() {}, destroy() {}, onError() {}, play() { this.plays.push(now); } };
      audio.push(item);
      return item;
    },
    createSelectorQuery() {
      const q = { in: () => q, select: () => q, boundingClientRect: fn => { q.callback = fn; return q; }, exec: () => q.callback?.({ left: 20, top: 100, width: 350, height: 500 }) };
      return q;
    },
  };
  const proxy = {};
  const scope = vue.effectScope();
  const vueBoundary = { ...vue, onMounted: fn => hooks.mounted.push(fn), onUnmounted: fn => hooks.unmounted.push(fn), getCurrentInstance: () => ({ proxy }) };
  const uniHooks = { onShow: fn => hooks.show.push(fn), onHide: fn => hooks.hide.push(fn), onUnload: fn => hooks.unmounted.push(fn) };
  const cache = new Map();
  const context = vm.createContext({ console, uni, Math, Date: class extends Date { static now() { return now; } },
    setTimeout: (fn, ms) => schedule(fn, ms), clearTimeout: id => timers.delete(id),
    setInterval: (fn, ms) => schedule(fn, ms, true), clearInterval: id => timers.delete(id) });
  function load(file) {
    file = path.resolve(__dirname, '..', file);
    if (cache.has(file)) return cache.get(file);
    let source = fs.readFileSync(file, 'utf8');
    // The tests exercise the WeChat branch. H5 gets a real browser check.
    source = source.replace(/\/\/ #ifdef H5[\s\S]*?\/\/ #endif/g, '');
    if (file.endsWith('.vue')) source = compileScript(parse(source, { filename: file }).descriptor, { id: file }).content;
    const code = transformSync(source, { format: 'cjs', loader: 'js' }).code;
    const module = { exports: {} };
    const requireModule = name => {
      if (name === 'vue') return vueBoundary;
      if (name === '@dcloudio/uni-app') return uniHooks;
      if (name.endsWith('.vue')) return {};
      return load(name.startsWith('@/') ? name.slice(2) : path.resolve(path.dirname(file), name));
    };
    vm.runInContext('(function(require,module,exports){' + code + '\n})', context)(requireModule, module, module.exports);
    cache.set(file, module.exports);
    return module.exports;
  }
  return {
    uni, storage, audio, listeners, timers, load,
    component(file, values = {}) {
      const component = load(file).default;
      const defaults = Object.fromEntries(Object.entries(component.props || {}).map(([key, def]) => [key, typeof def.default === 'function' ? def.default() : def.default]));
      const props = vue.reactive({ ...defaults, ...values });
      const state = scope.run(() => component.setup(props, { expose() {}, emit() {} }));
      return { state, props };
    },
    async lifecycle(name) { for (const fn of hooks[name]) await fn(); await vue.nextTick(); },
    async advance(ms) {
      const end = now + ms;
      for (;;) {
        const next = [...timers].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        const [id, timer] = next;
        now = timer.at;
        if (timer.repeat) timer.at += timer.ms; else timers.delete(id);
        timer.fn();
        await vue.nextTick();
      }
      now = end;
      await vue.nextTick();
    },
    read: key => JSON.parse(storage.get('toolbox_' + key) || 'null'),
    async close() { for (const fn of hooks.unmounted) fn(); scope.stop(); await vue.nextTick(); },
  };
}
module.exports = { harness };
