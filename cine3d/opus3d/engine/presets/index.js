import stylized from './stylized.js'; import lowpoly from './lowpoly.js'; import cel from './cel.js'; import clay from './clay.js'; import photoreal from './photoreal.js';
export const PRESETS = { stylized, lowpoly, cel, clay, photoreal };
export const PRESET_IDS = Object.keys(PRESETS);
export function getPreset(id) { const p = PRESETS[id]; if (!p) throw new Error(`unknown style "${id}" (có: ${PRESET_IDS.join(', ')})`); return p; }
