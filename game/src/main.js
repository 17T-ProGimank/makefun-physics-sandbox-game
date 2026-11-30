// Spanwright — main: game state, mouse/keyboard input, the loop, goal checks,
// scoring and stars. Wires physics + parts + levels + render + toolbar together.
// Round 2: the camera is wired in — mouse input maps through the zoomed view,
// and snaps/collapses throw twice the dust and sparks with a harder shake.
import { WORLD_WIDTH, WORLD_HEIGHT, GRID, STEP, snapToGrid, clamp } from './config.js';
import { PhysicsWorld } from './physics.js';
import { buildPartsIntoWorld, partCost, totalCost, eraseAt, clampToWorld } from './parts.js';
import { LEVELS, levelById } from './levels.js';
import { drawScene } from './render.js';
import { SoundBank } from './audio.js';
import { buildToolbar, refreshToolbar, keyForPart } from './toolbar.js';
import { shotFromUrl, applyShotPreset } from './shots.js';
import { computeCamera } from './camera.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

class SpanwrightGame {
  constructor() {
    this.world = new PhysicsWorld();
    this.sounds = new SoundBank();
    this.level = LEVELS[0];
    this.parts = [];
    this.built = [];
    this.mode = 'build';
    this.selectedPart = 'beam';
    this.spent = 0;
    this.score = 0;
    this.stars = 0;
    this.testSeconds = 0;
    this.holdSeconds = 0;
    this.banner = null;
    this.bannerLife = 0;
    this.puffs = [];
    this.sparks = [];
    this.shake = 0;
    this.dragStart = null;
    this.ghost = null;
    this.mouse = { x: 0, y: 0, inside: false };
    this.undoStack = [];
    this.won = false;
    this.snapWarned = false;
    this.time = 0;
    this.camera = null;
    this.resetLevel(this.level.id);
  }

  resetLevel(levelId) {
    this.level = levelById(levelId);
    this.parts = this.level.presetParts.map((part) => ({ ...part }));
    this.mode = 'build';
    this.won = false;
    this.score = 0;
    this.stars = 0;
    this.testSeconds = 0;
    this.holdSeconds = 0;
    this.banner = null;
    this.puffs = [];
    this.sparks = [];
    this.undoStack = [];
    this.world.segments = this.level.ground.map((s) => ({ ...s }));
    this.rebuildWorld();
    refreshToolbar(this);
  }

  selectLevel(levelId) {
    this.resetLevel(levelId);
  }

  rebuildWorld() {
    this.built = buildPartsIntoWorld(this.world, this.parts);
    this.spent = totalCost(this.parts);
  }

  pushUndo() {
    this.undoStack.push(JSON.stringify(this.parts));
    if (this.undoStack.length > 40) this.undoStack.shift();
  }

  undo() {
    if (this.mode === 'test') this.stopTest();
    const snapshot = this.undoStack.pop();
    if (!snapshot) return;
    this.parts = JSON.parse(snapshot);
    this.rebuildWorld();
    refreshToolbar(this);
  }

  clearBuild() {
    if (this.mode === 'test') this.stopTest();
    this.pushUndo();
    this.parts = this.level.presetParts.map((part) => ({ ...part }));
    this.rebuildWorld();
    refreshToolbar(this);
  }

  selectPart(type) {
    this.selectedPart = type;
    refreshToolbar(this);
  }

  startTest() {
    this.sounds.ensure();
    this.mode = 'test';
    this.testSeconds = 0;
    this.holdSeconds = 0;
    this.won = false;
    this.snapWarned = false;
    this.banner = null;
    this.world.time = 0;
    this.world.brokenCount = 0;
    refreshToolbar(this);
  }

  stopTest() {
    this.mode = 'build';
    this.banner = null;
    this.rebuildWorld();
    refreshToolbar(this);
  }

  toggleTest() {
    if (this.mode === 'test') this.stopTest();
    else this.startTest();
  }

  showBanner(title, sub, colour) {
    this.banner = { title, sub, colour: colour || '#ffd94d', life: 1 };
  }

  placePartAt(x, y) {
    const point = clampToWorld(snapToGrid(x), snapToGrid(y));
    if (this.selectedPart === 'erase') {
      if (eraseAt(this.world, this.parts, point.x, point.y)) {
        this.sounds.ensure();
        this.sounds.place();
        refreshToolbar(this);
      }
      return;
    }
    if (this.spent + partCost(this.selectedPart) > this.level.budget) {
      this.showBanner('OVER BUDGET', 'That part costs more than the budget allows.', '#e84c5a');
      return;
    }
    this.pushUndo();
    const part = { type: this.selectedPart, x: point.x, y: point.y };
    if (this.selectedPart === 'balloon') part.colour = ['#e84c5a', '#f2a541', '#4a90d9'][this.parts.length % 3];
    this.parts.push(part);
    this.rebuildWorld();
    this.sounds.ensure();
    this.sounds.place();
    this.spawnPuff(point.x, point.y);
    refreshToolbar(this);
  }

  placeBeam(x1, y1, x2, y2) {
    const a = clampToWorld(snapToGrid(x1), snapToGrid(y1));
    const b = clampToWorld(snapToGrid(x2), snapToGrid(y2));
    if (Math.hypot(b.x - a.x, b.y - a.y) < GRID) return;
    if (Math.hypot(b.x - a.x, b.y - a.y) > 260) {
      this.showBanner('TOO LONG', 'One beam can span at most 260 px — join shorter beams.', '#e84c5a');
      return;
    }
    if (this.spent + partCost(this.selectedPart) > this.level.budget) {
      this.showBanner('OVER BUDGET', 'That part costs more than the budget allows.', '#e84c5a');
      return;
    }
    this.pushUndo();
    this.parts.push({ type: this.selectedPart, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
    this.rebuildWorld();
    this.sounds.ensure();
    this.sounds.place();
    refreshToolbar(this);
  }

  spawnPuff(x, y) {
    this.puffs.push({ x, y, size: 8 + Math.random() * 8, life: 0.9 });
  }

  spawnSpark(x, y) {
    this.sparks.push({ x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 14, life: 1 });
  }

  collectEvents() {
    for (const event of this.world.breakEvents) {
      // A snap throws twice the debris it used to, and shakes harder.
      this.spawnSpark(event.x, event.y);
      this.spawnSpark(event.x, event.y);
      this.spawnPuff(event.x, event.y);
      this.shake = Math.min(18, this.shake + 6);
      this.sounds.snap();
    }
    this.world.breakEvents = [];
    for (const event of this.world.impactEvents) {
      // A hard landing kicks up a double puff of dust.
      this.spawnPuff(event.x, event.y);
      this.spawnPuff(event.x, event.y);
      if (event.strength > 500) this.shake = Math.min(18, this.shake + 3);
      this.sounds.thud(event.strength);
    }
    this.world.impactEvents = [];
  }

  scoreForWin() {
    const underBudget = Math.max(0, this.level.budget - this.spent);
    const timeBonus = Math.max(0, 600 - Math.floor(this.testSeconds) * 20);
    return 1000 + underBudget * 60 + timeBonus;
  }

  starsForWin() {
    if (this.spent <= this.level.budget * 0.6) return 3;
    if (this.spent <= this.level.budget) return 2;
    return 1;
  }

  update(dt) {
    this.time += dt;
    if (this.banner) {
      this.banner.life -= dt * 0.25;
      if (this.banner.life <= 0) this.banner = null;
    }
    for (const puff of this.puffs) puff.life -= dt * 1.4;
    this.puffs = this.puffs.filter((p) => p.life > 0);
    for (const spark of this.sparks) spark.life -= dt * 2.2;
    this.sparks = this.sparks.filter((s) => s.life > 0);
    this.shake = Math.max(0, this.shake - dt * 22);
    if (this.mode !== 'test') return;
    this.world.stepFrame();
    this.testSeconds += STEP;
    this.collectEvents();
    const result = this.level.checkGoal(this.world, this.built, this.holdSeconds);
    if (result.reaching) this.holdSeconds += STEP;
    else this.holdSeconds = 0;
    if (result.won && !this.won) {
      this.won = true;
      this.stars = this.starsForWin();
      this.score = this.scoreForWin();
      this.showBanner(`GOAL! ${'★'.repeat(this.stars)}${'☆'.repeat(3 - this.stars)}`, `${this.level.name} complete — ${this.score} pts. Build it cheaper for more stars!`);
      this.sounds.win();
      refreshToolbar(this);
    }
    if (this.world.brokenCount >= 10 && !this.banner && !this.won && !this.snapWarned) {
      this.snapWarned = true;
      this.showBanner('IT SNAPPED!', 'Too much strain — rebuild it stronger, or lighter.', '#e84c5a');
      this.sounds.lose();
    }
  }

  draw() {
    drawScene(ctx, this.world, this, this.time);
  }
}

function fitCanvas() {
  const stage = document.getElementById('stage');
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const scale = Math.min(width / WORLD_WIDTH, height / WORLD_HEIGHT);
  canvas.width = WORLD_WIDTH;
  canvas.height = WORLD_HEIGHT;
  canvas.style.width = `${Math.floor(WORLD_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(WORLD_HEIGHT * scale)}px`;
}

// Mouse position in world coords: the canvas shows a zoomed camera view, so
// screen pixels map through the camera (divide by zoom, add the view origin).
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  const camera = computeCamera(game);
  const sx = ((event.clientX - rect.left) / rect.width) * WORLD_WIDTH;
  const sy = ((event.clientY - rect.top) / rect.height) * WORLD_HEIGHT;
  return {
    x: camera.x + sx / camera.zoom,
    y: camera.y + sy / camera.zoom,
  };
}

const game = new SpanwrightGame();

buildToolbar(game, {
  selectPart: (type) => game.selectPart(type),
  toggleTest: () => game.toggleTest(),
  undo: () => game.undo(),
  clearBuild: () => game.clearBuild(),
  toggleSound: () => { game.sounds.muted = !game.sounds.muted; },
  selectLevel: (id) => game.selectLevel(id),
});

canvas.addEventListener('mousedown', (event) => {
  if (game.mode === 'test') return;
  const point = canvasPoint(event);
  game.dragStart = point;
  game.mouse = { ...point, inside: true };
});

canvas.addEventListener('mousemove', (event) => {
  const point = canvasPoint(event);
  game.mouse = { ...point, inside: true };
  if (game.dragStart && (game.selectedPart === 'beam' || game.selectedPart === 'rope')) {
    game.ghost = {
      type: game.selectedPart,
      x1: snapToGrid(game.dragStart.x),
      y1: snapToGrid(game.dragStart.y),
      x2: snapToGrid(point.x),
      y2: snapToGrid(point.y),
    };
  } else if (game.mode === 'build') {
    game.ghost = { type: game.selectedPart, x: snapToGrid(point.x), y: snapToGrid(point.y) };
  }
});

canvas.addEventListener('mouseup', (event) => {
  if (game.mode === 'test' || !game.dragStart) return;
  const point = canvasPoint(event);
  if (game.selectedPart === 'beam' || game.selectedPart === 'rope') {
    const moved = Math.hypot(point.x - game.dragStart.x, point.y - game.dragStart.y);
    if (moved > 12) game.placeBeam(game.dragStart.x, game.dragStart.y, point.x, point.y);
    else game.placePartAt(point.x, point.y);
  } else {
    game.placePartAt(point.x, point.y);
  }
  game.dragStart = null;
  game.ghost = null;
});

canvas.addEventListener('mouseleave', () => {
  game.mouse.inside = false;
  game.ghost = null;
  game.dragStart = null;
});

window.addEventListener('keydown', (event) => {
  const part = keyForPart(event);
  if (part) { game.selectPart(part); return; }
  if (event.code === 'Space') { event.preventDefault(); game.toggleTest(); }
  if (event.key === 'z' || event.key === 'Z') game.undo();
  if (event.key === 'r' || event.key === 'R') game.clearBuild();
  if (event.key === 'Escape' && game.mode === 'test') game.stopTest();
});

window.addEventListener('resize', fitCanvas);
fitCanvas();
refreshToolbar(game);

const shot = shotFromUrl();
if (shot) {
  applyShotPreset(game, shot);
  refreshToolbar(game);
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  game.update(dt);
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
