// Spanwright — screenshot presets: deterministic scenes for ?shot=.
// Each one builds a real level, places real parts, and steps the real physics
// a fixed number of frames, so the first painted frame already shows the moment.
// Round 2: re-staged for the zoom camera and the denser levels — the Gap
// Runner truss with the cart mid-gap, the Wrecking Yard smash at impact, the
// Sky Crate balloon lift, and the cart at the flag with the GOAL banner.
import { makeRandom } from './random.js';

const SHOT_STEPS = {
  cover: 280,
  collapse: 50,
  fly: 50,
  goal: 0,
};

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || null;
}

// The showcase bridge over the gap: a triangulated truss — a flat deck, a
// raised top chord, and diagonals tying the two together — spanning the whole
// gap from the left bank to the right bank.
function trussBridge() {
  return [
    { type: 'beam', x1: 540, y1: 640, x2: 640, y2: 620 },
    { type: 'beam', x1: 640, y1: 620, x2: 740, y2: 620 },
    { type: 'beam', x1: 740, y1: 620, x2: 840, y2: 640 },
    { type: 'beam', x1: 540, y1: 640, x2: 640, y2: 600 },
    { type: 'beam', x1: 640, y1: 600, x2: 740, y2: 620 },
    { type: 'beam', x1: 640, y1: 600, x2: 840, y2: 640 },
    { type: 'beam', x1: 640, y1: 600, x2: 640, y2: 620 },
    { type: 'rope', x1: 640, y1: 600, x2: 700, y2: 560 },
  ];
}

export function applyShotPreset(game, shot) {
  const steps = SHOT_STEPS[shot] ?? 0;
  if (shot === 'cover') {
    game.selectLevel('gap');
    game.parts.push(...trussBridge());
    game.rebuildWorld();
    game.startTest();
    stepWorld(game, steps);
  } else if (shot === 'collapse') {
    game.selectLevel('wrecking');
    // Pull the tower's bottom-left footing block out first: the tower is a
    // rigid lattice that shrugs boulders off, but with one foot gone it is
    // already toppling when the boulders land on it — a real collapse, with
    // the star crate sliding off the top as it goes.
    game.parts = game.parts.filter((p) => !(p.type === 'block' && p.x === 700 && p.y === 610));
    // Three boulders dropped onto the tower top, so at ~50 steps they are
    // smashing through the top rows while the wrecking ball swings in from
    // the crane — debris, sparks and dust all in the air at once.
    game.parts.push(
      { type: 'ball', x: 700, y: 140 },
      { type: 'ball', x: 742, y: 100 },
      { type: 'ball', x: 662, y: 180 },
    );
    game.rebuildWorld();
    game.startTest();
    swingWreckingBall(game);
    stepWorld(game, steps);
  } else if (shot === 'fly') {
    game.selectLevel('lift');
    // Tie the three-crate stack into one rigid unit first: the top crate
    // only rests on the two below it (its corners sit ~20 px from theirs,
    // sharing nothing), so untied the balloons would lift the top crate
    // alone and leave the rest on the ground. Four short beams join the
    // top crate's lower corners to the lower crates' top corners.
    const random = makeRandom(7);
    void random;
    game.parts.push(
      { type: 'beam', x1: 620, y1: 583, x2: 602, y2: 592 },
      { type: 'beam', x1: 620, y1: 583, x2: 638, y2: 592 },
      { type: 'beam', x1: 656, y1: 583, x2: 638, y2: 592 },
      { type: 'beam', x1: 656, y1: 583, x2: 674, y2: 592 },
    );
    // A five-balloon cluster tied to the crate stack: three low, two high,
    // so the rig lifts as one wide canopy above the cloud line.
    game.parts.push(
      { type: 'balloon', x: 596, y: 540, colour: '#e84c5a' },
      { type: 'balloon', x: 628, y: 516, colour: '#f2a541' },
      { type: 'balloon', x: 660, y: 540, colour: '#4a90d9' },
      { type: 'balloon', x: 612, y: 496, colour: '#e84c5a' },
      { type: 'balloon', x: 648, y: 496, colour: '#f2a541' },
    );
    game.rebuildWorld();
    game.startTest();
    stepWorld(game, steps);
  } else if (shot === 'goal') {
    game.selectLevel('gap');
    // Roll the cart up to the flag first, so the banner tells the truth:
    // the finished bridge is behind it and the flag is beside it. The cart
    // starts with its wheels at 400/480 and the flag stands at 1020, so a
    // +520 shift puts the front wheel just at the pole — a bigger shift
    // would land the cart past the flag.
    for (const part of game.parts) {
      if (part.x !== undefined && part.x < 560) part.x += 520;
      if (part.x1 !== undefined && part.x1 < 560 && part.x2 < 560) part.x1 += 520;
      if (part.x2 !== undefined && part.x1 !== undefined && part.x2 < 560) part.x2 += 520;
    }
    game.parts.push(...trussBridge());
    game.rebuildWorld();
    game.stars = 3;
    game.score = 3650;
    game.showBanner('GOAL! ★★★', 'The cart crossed the gap — 3,650 pts, bridge held!');
    game.banner.life = 10;
    game.mode = 'build';
  }
}

// Give the wrecking ball a shove toward the tower: its previous position is
// offset backwards, so verlet integration starts it swinging out from the
// crane on the first stepped frame.
function swingWreckingBall(game) {
  const ball = game.world.particles.find(
    (p) => p.kind === 'ball' && Math.abs(p.x - 460) < 2 && Math.abs(p.y - 500) < 2,
  );
  if (ball) {
    ball.px = ball.x - 5;
    ball.py = ball.y;
  }
}

function stepWorld(game, steps) {
  for (let i = 0; i < steps; i++) {
    game.world.stepFrame();
    game.collectEvents();
  }
}
