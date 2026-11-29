// Spanwright — levels: the ground the player builds on, the preset parts each
// challenge starts with, and the win condition the game watches while testing.
import { WORLD_WIDTH, WORLD_HEIGHT } from './config.js';

function groundSegments() {
  return [{ x1: 0, y1: 640, x2: WORLD_WIDTH, y2: 640 }];
}

export const LEVELS = [
  {
    id: 'gap',
    name: 'Gap Runner',
    short: 'Bridge the gap, roll the cart to the flag.',
    goal: 'Get the cart across the gap to the flag',
    budget: 24,
    ground: [
      { x1: 0, y1: 640, x2: 560, y2: 640 },
      { x1: 820, y1: 640, x2: WORLD_WIDTH, y2: 640 },
      { x1: 560, y1: 640, x2: 560, y2: WORLD_HEIGHT, x2b: 0 },
      { x1: 820, y1: 640, x2: 820, y2: WORLD_HEIGHT },
    ],
    flag: { x: 1060, y: 640 },
    presetParts: [
      { type: 'wheel', x: 220, y: 612, speed: 9 },
      { type: 'wheel', x: 300, y: 612, speed: 9 },
      { type: 'beam', x1: 220, y1: 612, x2: 300, y2: 612 },
      { type: 'block', x: 260, y: 580 },
      { type: 'beam', x1: 242, y1: 598, x2: 220, y2: 612 },
      { type: 'beam', x1: 278, y1: 598, x2: 300, y2: 612 },
    ],
    checkGoal(world, built) {
      const cart = built.find((b) => b.wheel);
      if (!cart) return { won: false, progress: 0 };
      const hub = cart.wheel.hub;
      const progress = Math.max(0, Math.min(1, (hub.x - 220) / (1060 - 220)));
      return { won: hub.x > 1030 && hub.y < 660, progress };
    },
  },
  {
    id: 'lift',
    name: 'Sky Crate',
    short: 'Lift the crate above the cloud line with balloons and thrusters.',
    goal: 'Lift the crate above the cloud line and hold it there',
    budget: 24,
    ground: [
      { x1: 0, y1: 640, x2: WORLD_WIDTH, y2: 640 },
    ],
    cloudLine: 330,
    presetParts: [
      { type: 'block', x: 300, y: 610 },
      { type: 'block', x: 336, y: 610 },
      { type: 'block', x: 318, y: 565 },
    ],
    checkGoal(world, built, holdSeconds) {
      const crates = world.particles.filter((p) => p.kind === 'block');
      if (crates.length === 0) return { won: false, progress: 0 };
      const top = Math.min(...crates.map((p) => p.y));
      const progress = Math.max(0, Math.min(1, (640 - top) / (640 - 330)));
      const reaching = top < 330;
      return { won: reaching && (holdSeconds || 0) >= 2, progress, reaching };
    },
  },
  {
    id: 'tower',
    name: 'Star Tower',
    short: 'Build a tower that reaches the star line and stands for 5 seconds.',
    goal: 'Reach the star line and hold it for 5 seconds',
    budget: 18,
    ground: groundSegments(),
    starLine: 200,
    presetParts: [
      { type: 'block', x: 640, y: 610 },
    ],
    checkGoal(world, built, holdSeconds) {
      const tops = world.particles.filter((p) => p.kind !== 'balloon');
      if (tops.length === 0) return { won: false, progress: 0 };
      const top = Math.min(...tops.map((p) => p.y));
      const progress = Math.max(0, Math.min(1, (640 - top) / (640 - 200)));
      const reaching = top < 200;
      return { won: reaching && (holdSeconds || 0) >= 5, progress, reaching };
    },
  },
  {
    id: 'yard',
    name: 'Free Yard',
    short: 'No goal, no timer — smash boulders, stack junk, see what holds.',
    goal: 'Free play — break things, stack things, have fun',
    budget: 30,
    ground: groundSegments(),
    presetParts: [
      { type: 'ball', x: 200, y: 500 },
      { type: 'ball', x: 1050, y: 500 },
      { type: 'block', x: 640, y: 610 },
      { type: 'block', x: 676, y: 610 },
      { type: 'block', x: 658, y: 565 },
      { type: 'beam', x1: 600, y1: 560, x2: 716, y2: 560 },
    ],
    checkGoal(world, built) {
      return { won: false, progress: Math.min(1, world.brokenCount / 8) };
    },
  },
];

export function levelById(id) {
  return LEVELS.find((level) => level.id === id) || LEVELS[0];
}
