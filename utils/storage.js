// utils/storage.js — 本地存储封装

const PREFIX = 'toolbox_';

/**
 * 读取存储值
 * @param {string} key - 不带前缀的 key
 * @param {*} fallback - 默认值
 */
export function load(key, fallback = null) {
  try {
    const raw = uni.getStorageSync(PREFIX + key);
    return raw !== '' ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * 写入存储值
 */
export function save(key, value) {
  try {
    uni.setStorageSync(PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.warn('storage save failed', key, e);
  }
}

/**
 * 删除存储值
 */
export function remove(key) {
  try {
    uni.removeStorageSync(PREFIX + key);
  } catch (e) {
    console.warn('storage remove failed', key, e);
  }
}

export default { load, save, remove };
