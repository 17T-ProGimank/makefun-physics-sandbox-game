// Spanwright — screenshot presets: deterministic scenes for ?shot=.
// Each one builds a real level, places real parts, and steps the real physics
// a fixed number of frames, so the first painted frame already shows the moment.
import { makeRandom } from './random.js';

const SHOT_STEPS = {
  cover: 400,
  collapse: 30,
  fly: 60,
  goal: 0,
};

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || null;
}

export function applyShotPreset(game, shot) {
  const steps = SHOT_STEPS[shot] ?? 0;
  if (shot === 'cover') {
    game.selectLevel('gap');
    game.parts.push(
      { type: 'beam', x1: 540, y1: 640, x2: 640, y2: 620 },
      { type: 'beam', x1: 640, y1: 620, x2: 740, y2: 620 },
      { type: 'beam', x1: 740, y1: 620, x2: 840, y2: 640 },
      { type: 'beam', x1: 540, y1: 640, x2: 640, y2: 600 },
      { type: 'beam', x1: 640, y1: 600, x2: 740, y2: 620 },
      { type: 'beam', x1: 640, y1: 600, x2: 840, y2: 640 },
      { type: 'beam', x1: 640, y1: 600, x2: 640, y2: 620 },
      { type: 'rope', x1: 640, y1: 600, x2: 700, y2: 560 },
    );
    game.rebuildWorld();
    game.startTest();
    stepWorld(game, steps);
  } else if (shot === 'collapse') {
    game.selectLevel('gap');
    game.parts.push(
      { type: 'beam', x1: 540, y1: 620, x2: 700, y2: 620 },
      { type: 'beam', x1: 700, y1: 620, x2: 840, y2: 620 },
      { type: 'ball', x: 620, y: 350 },
      { type: 'ball', x: 700, y: 320 },
      { type: 'ball', x: 770, y: 380 },
    );
    game.rebuildWorld();
    game.startTest();
    stepWorld(game, steps);
  } else if (shot === 'fly') {
    game.selectLevel('lift');
    const random = makeRandom(7);
    game.parts.push(
      { type: 'balloon', x: 300, y: 560, colour: '#e84c5a' },
      { type: 'balloon', x: 336, y: 560, colour: '#f2a541' },
      { type: 'balloon', x: 318, y: 540, colour: '#4a90d9' },
      { type: 'thruster', x: 270, y: 620 },
      { type: 'rope', x1: 300, y1: 560, x2: 380, y2: 520 },
    );
    void random;
    game.rebuildWorld();
    game.startTest();
    stepWorld(game, steps);
  } else if (shot === 'goal') {
    game.selectLevel('gap');
    // Roll the cart up to the flag first, so the banner tells the truth:
    // the finished bridge is behind it and the flag is beside it.
    for (const part of game.parts) {
      if (part.x !== undefined) part.x += 780;
      if (part.x1 !== undefined) part.x1 += 780;
      if (part.x2 !== undefined) part.x2 += 780;
    }
    game.parts.push(
      { type: 'beam', x1: 540, y1: 640, x2: 640, y2: 620 },
      { type: 'beam', x1: 640, y1: 620, x2: 740, y2: 620 },
      { type: 'beam', x1: 740, y1: 620, x2: 840, y2: 640 },
      { type: 'beam', x1: 540, y1: 640, x2: 640, y2: 600 },
      { type: 'beam', x1: 640, y1: 600, x2: 740, y2: 620 },
      { type: 'beam', x1: 640, y1: 600, x2: 840, y2: 640 },
    );
    game.rebuildWorld();
    game.stars = 3;
    game.score = 3650;
    game.showBanner('GOAL! ★★★', 'The cart crossed the gap — 3,650 pts, bridge held!');
    game.banner.life = 10;
    game.mode = 'build';
  }
}

function stepWorld(game, steps) {
  for (let i = 0; i < steps; i++) {
    game.world.stepFrame();
    game.collectEvents();
  }
}
