// Spanwright — shared constants: world size, colours, part costs, tuning.
// One place for every number the other modules agree on, so a tweak lands everywhere.
export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const GRAVITY = 1500;
export const GRID = 20;
export const STEP = 1 / 60;
export const SUBSTEPS = 2;
export const CONSTRAINT_PASSES = 8;

// Round 2 camera: zoom into the build zone instead of showing the whole world,
// so structures fill the frame. FOCUS is the build-zone box in world coords;
// ZOOM is how much larger it renders on the 1280x720 canvas.
export const CAMERA = {
  ZOOM: 1.7,
  FOCUS: { x1: 380, y1: 360, x2: 980, y2: 720 },
};

export const COSTS = {
  beam: 1,
  rope: 1,
  block: 3,
  wheel: 4,
  balloon: 3,
  thruster: 4,
  ball: 2,
};

export const PART_NAMES = {
  beam: 'Beam',
  rope: 'Rope',
  block: 'Block',
  wheel: 'Wheel',
  balloon: 'Balloon',
  thruster: 'Thruster',
  ball: 'Ball',
};

export const PART_KEYS = ['beam', 'block', 'wheel', 'rope', 'balloon', 'thruster', 'ball'];

export const COLOURS = {
  skyTop: '#7ec8f2',
  skyBottom: '#dff3ff',
  hillFar: '#9ccb8e',
  hillNear: '#6faf6a',
  ground: '#8a6a44',
  groundTop: '#a8875c',
  cliff: '#7d6242',
  wood: '#b07a3e',
  woodDark: '#7c5223',
  woodLight: '#d9a55e',
  steel: '#5d6b7a',
  steelLight: '#93a5b5',
  rope: '#e8d9a0',
  balloon: '#e84c5a',
  balloon2: '#f2a541',
  thruster: '#3d4a5c',
  flame: '#ffb02e',
  ball: '#4a90d9',
  crate: '#c98f3d',
  flag: '#e84c5a',
  bolt: '#3a2c18',
  ghost: 'rgba(255,255,255,0.55)',
};

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function snapToGrid(value) {
  return Math.round(value / GRID) * GRID;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}
