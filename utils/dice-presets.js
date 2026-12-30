// utils/dice-presets.js — 内置骰子库

/**
 * 骰子材质类型
 */
export const MATERIALS = [
  { id: 'wood', name: '木质', color1: '#f5e6d3', color2: '#d4a574' },
  { id: 'bone', name: '骨制', color1: '#faf5eb', color2: '#d9c9a5' },
  { id: 'metal', name: '金属', color1: '#c0c0c0', color2: '#808080' },
  { id: 'gem', name: '宝石', color1: '#e74c3c', color2: '#8b0000' },
];

/**
 * 预设骰子（不可删除）
 */
export const PRESET_DICE = [
  { id: 'preset-d4', name: 'D4', faces: 4, material: 'bone', isPreset: true },
  { id: 'preset-d6', name: 'D6', faces: 6, material: 'wood', isPreset: true },
  { id: 'preset-d8', name: 'D8', faces: 8, material: 'bone', isPreset: true },
  { id: 'preset-d10', name: 'D10', faces: 10, material: 'metal', isPreset: true },
  { id: 'preset-d12', name: 'D12', faces: 12, material: 'gem', isPreset: true },
  { id: 'preset-d20', name: 'D20', faces: 20, material: 'gem', isPreset: true },
];

/**
 * 默认骰子组合（1 个 D6）
 */
export const DEFAULT_DICE_COMBO = [
  { id: 'preset-d6', count: 1 },
];

// Older libraries may contain just the user's dice. Restore missing presets without losing finishes.
export function mergeDiceLibrary(saved) {
  const library = Array.isArray(saved) ? saved : [];
  const presets = PRESET_DICE.map(die => {
    const stored = library.find(item => item?.id === die.id);
    const material = MATERIALS.some(m => m.id === stored?.material) ? stored.material : die.material;
    return { ...die, material };
  });
  return [...presets, ...library.filter(die => die?.id && !die.isPreset && !presets.some(p => p.id === die.id))];
}

export default { MATERIALS, PRESET_DICE, DEFAULT_DICE_COMBO };
