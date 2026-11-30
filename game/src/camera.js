// Spanwright — camera: the round-2 zoom that frames the action instead of
// showing the whole 1280x720 world. Pure functions, no DOM: given the game
// state it returns the world-space rectangle the canvas shows, and the two
// helpers apply / reset that transform on a 2d context.
//
// Build mode: fixed on the level's build zone (CAMERA.FOCUS) so the player
// always sees where they are building. Test mode: follows the cart (first
// wheel hub) or, with no wheels, the centroid of the blocks — the crate on
// Sky Crate, the tower on Wrecking Yard — clamped inside the world.
import { WORLD_WIDTH, WORLD_HEIGHT, CAMERA, clamp } from './config.js';

export function computeCamera(game) {
  const zoom = CAMERA.ZOOM;
  const viewW = WORLD_WIDTH / zoom;
  const viewH = WORLD_HEIGHT / zoom;
  let cx = (CAMERA.FOCUS.x1 + CAMERA.FOCUS.x2) / 2;
  let cy = (CAMERA.FOCUS.y1 + CAMERA.FOCUS.y2) / 2;
  if (game && game.mode === 'test') {
    const target = testTarget(game);
    if (target) {
      cx = target.x;
      cy = target.y;
    }
  }
  const x = clamp(cx - viewW / 2, 0, WORLD_WIDTH - viewW);
  const y = clamp(cy - viewH / 2, 0, WORLD_HEIGHT - viewH);
  return { x, y, zoom };
}

function testTarget(game) {
  const built = game.built || [];
  for (const entry of built) {
    if (entry.wheel) return entry.wheel.hub;
  }
  const blocks = [];
  const particles = (game.world && game.world.particles) || [];
  for (const p of particles) {
    if (p.kind === 'block') blocks.push(p);
  }
  if (blocks.length > 0) {
    let x = 0;
    let y = 0;
    for (const p of blocks) {
      x += p.x;
      y += p.y;
    }
    return { x: x / blocks.length, y: y / blocks.length };
  }
  return null;
}

export function applyCamera(ctx, camera) {
  ctx.setTransform(camera.zoom, 0, 0, camera.zoom, -camera.x * camera.zoom, -camera.y * camera.zoom);
}

export function resetCamera(ctx) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
