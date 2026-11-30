// Spanwright — levels: the ground the player builds on, the preset parts each
// challenge starts with, and the win condition the game watches while testing.
// Round 2: the Gap Runner cart moved into the camera's build zone and gained
// approach beams, the Sky Crate stack moved to centre frame, and a 5th level
// — Wrecking Yard — adds a tall pre-built tower with a star crate on top and
// a wrecking ball hanging from a crane, ready to smash.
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
    flag: { x: 1020, y: 640 },
    presetParts: [
      // Cart: two powered wheels, a chassis beam, a block body and diagonal
      // struts — a little triangulated truss on wheels, starting inside the
      // camera's build zone so it is big in frame from the first second.
      { type: 'wheel', x: 400, y: 612, speed: 9 },
      { type: 'wheel', x: 480, y: 612, speed: 9 },
      { type: 'beam', x1: 400, y1: 612, x2: 480, y2: 612 },
      { type: 'block', x: 440, y: 580 },
      { type: 'beam', x1: 422, y1: 598, x2: 400, y2: 612 },
      { type: 'beam', x1: 458, y1: 598, x2: 480, y2: 612 },
      { type: 'beam', x1: 422, y1: 562, x2: 480, y2: 612 },
      { type: 'beam', x1: 458, y1: 562, x2: 400, y2: 612 },
      // Approach beams: a head start onto the gap so the first span is short.
      { type: 'beam', x1: 560, y1: 640, x2: 620, y2: 620 },
      { type: 'beam', x1: 620, y1: 620, x2: 680, y2: 620 },
    ],
    checkGoal(world, built) {
      const cart = built.find((b) => b.wheel);
      if (!cart) return { won: false, progress: 0 };
      const hub = cart.wheel.hub;
      const progress = Math.max(0, Math.min(1, (hub.x - 400) / (1020 - 400)));
      return { won: hub.x > 990 && hub.y < 660, progress };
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
      { type: 'block', x: 620, y: 610 },
      { type: 'block', x: 656, y: 610 },
      { type: 'block', x: 638, y: 565 },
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
    id: 'wrecking',
    name: 'Wrecking Yard',
    short: 'Smash the tower, drop the star crate from the top.',
    goal: 'Smash the tower, drop the star crate',
    budget: 54,
    ground: groundSegments(),
    presetParts: [
      // The tower: six rows of two blocks, braced with cross beams, with a
      // single gold star crate balanced on top. It stands on its own — the
      // player only has to bring it down.
      { type: 'block', x: 700, y: 610 },
      { type: 'block', x: 736, y: 610 },
      { type: 'block', x: 700, y: 574 },
      { type: 'block', x: 736, y: 574 },
      { type: 'block', x: 700, y: 538 },
      { type: 'block', x: 736, y: 538 },
      { type: 'block', x: 700, y: 502 },
      { type: 'block', x: 736, y: 502 },
      { type: 'block', x: 700, y: 466 },
      { type: 'block', x: 736, y: 466 },
      { type: 'block', x: 700, y: 430 },
      { type: 'block', x: 736, y: 430 },
      { type: 'beam', x1: 682, y1: 592, x2: 754, y2: 592 },
      { type: 'beam', x1: 682, y1: 520, x2: 754, y2: 520 },
      { type: 'beam', x1: 682, y1: 448, x2: 754, y2: 448 },
      { type: 'block', x: 718, y: 394, star: true },
      // The crane: an A-frame with a wrecking ball hanging from a rope off
      // its apex. The ball is listed before the rope so the rope's lower
      // joint reuses the ball particle and the ball truly hangs from it.
      { type: 'beam', x1: 400, y1: 640, x2: 460, y2: 400 },
      { type: 'beam', x1: 520, y1: 640, x2: 460, y2: 400 },
      { type: 'beam', x1: 430, y1: 520, x2: 490, y2: 520 },
      { type: 'ball', x: 460, y: 500 },
      { type: 'rope', x1: 460, y1: 400, x2: 460, y2: 500 },
    ],
    checkGoal(world, built, holdSeconds) {
      const star = built.find((b) => b.part && b.part.star);
      if (!star || star.particles.length === 0) return { won: false, progress: 0 };
      let cy = 0;
      for (const p of star.particles) cy += p.y;
      cy /= star.particles.length;
      const progress = Math.max(0, Math.min(1, (cy - 394) / (600 - 394)));
      return { won: cy > 580, progress };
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
      { type: 'ball', x: 420, y: 500 },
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
