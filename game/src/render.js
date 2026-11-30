// Spanwright — rendering: sky, hills, ground, and every part drawn with weight
// (wood grain, steel rims, rope sag, balloon shading, thruster flame, dust).
// Round 2: the sky, sun and clouds paint full-frame in screen space BEFORE the
// camera transform; hills, ground, parts and effects draw THROUGH the camera,
// so structures render ~1.7x larger and fill the frame. The GOAL banner and
// the screen-shake flash stay in screen space so they are always readable.
import { WORLD_WIDTH, WORLD_HEIGHT, COLOURS } from './config.js';
import { makeRandom } from './random.js';
import { computeCamera, applyCamera, resetCamera } from './camera.js';

const skyRandom = makeRandom(20261129);
const CLOUDS = Array.from({ length: 6 }, (_, i) => ({
  x: 80 + i * 210 + skyRandom() * 60,
  y: 50 + skyRandom() * 110,
  scale: 0.7 + skyRandom() * 0.8,
  speed: 4 + skyRandom() * 6,
}));
const HILLS = Array.from({ length: 9 }, (_, i) => ({
  x: i * 170 - 40,
  radius: 80 + skyRandom() * 55,
}));

export function drawScene(ctx, world, game, time) {
  // Screen space: sky, sun and clouds fill the whole canvas, unzoomed.
  drawSky(ctx, time);
  // World space, through the camera: everything the player builds and breaks.
  const camera = computeCamera(game);
  if (game.shake > 0.5) {
    camera.x += (Math.random() - 0.5) * game.shake;
    camera.y += (Math.random() - 0.5) * game.shake;
  }
  game.camera = camera;
  applyCamera(ctx, camera);
  drawHills(ctx);
  drawGround(ctx, game.level);
  drawFlag(ctx, game.level, time);
  drawStarLine(ctx, game.level);
  drawCloudLine(ctx, game.level);
  drawStarCrate(ctx, game);
  drawConstraints(ctx, world);
  drawParticles(ctx, world, time);
  drawEffects(ctx, game);
  drawBuildGhost(ctx, game);
  // Back to screen space: banner, hint text and the shake flash.
  resetCamera(ctx);
  drawGhostHint(ctx, game);
  drawBanner(ctx, game);
  if (game.shake > 0.5) {
    ctx.fillStyle = `rgba(255,60,30,${Math.min(0.12, game.shake * 0.01)})`;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }
}

function drawSky(ctx, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
  gradient.addColorStop(0, COLOURS.skyTop);
  gradient.addColorStop(1, COLOURS.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(1120, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (const cloud of CLOUDS) {
    const cx = ((cloud.x + time * cloud.speed) % (WORLD_WIDTH + 240)) - 120;
    ctx.beginPath();
    ctx.ellipse(cx, cloud.y, 52 * cloud.scale, 18 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 34 * cloud.scale, cloud.y + 6, 36 * cloud.scale, 14 * cloud.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx) {
  ctx.fillStyle = COLOURS.hillFar;
  for (const hill of HILLS) {
    ctx.beginPath();
    ctx.arc(hill.x, 690, hill.radius, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = COLOURS.hillNear;
  for (const hill of HILLS) {
    ctx.beginPath();
    ctx.arc(hill.x + 90, 700, hill.radius * 0.7, Math.PI, 0);
    ctx.fill();
  }
}

function drawGround(ctx, level) {
  ctx.fillStyle = COLOURS.ground;
  ctx.fillRect(0, 640, WORLD_WIDTH, WORLD_HEIGHT - 640);
  ctx.fillStyle = COLOURS.groundTop;
  ctx.fillRect(0, 640, WORLD_WIDTH, 10);
  ctx.fillStyle = COLOURS.cliff;
  for (const segment of level.ground) {
    if (segment.y1 === 640 && segment.y2 === 640) continue;
    ctx.fillRect(Math.min(segment.x1, segment.x2) - 4, Math.min(segment.y1, segment.y2), 8, Math.abs(segment.y2 - segment.y1));
  }
  if (level.id === 'gap') {
    ctx.fillStyle = '#5d7a8c';
    ctx.fillRect(560, 640, 260, 80);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(560, 648, 260, 6);
    ctx.fillStyle = '#e8f4f8';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText('THE GAP', 640, 690);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let x = 30; x < WORLD_WIDTH; x += 90) {
    ctx.fillRect(x, 664, 26, 8);
    ctx.fillRect(x + 40, 688, 18, 6);
  }
}

function drawFlag(ctx, level, time) {
  if (!level.flag) return;
  const wave = Math.sin(time * 5) * 4;
  ctx.strokeStyle = '#5a4632';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(level.flag.x, level.flag.y);
  ctx.lineTo(level.flag.x, level.flag.y - 84);
  ctx.stroke();
  ctx.fillStyle = COLOURS.flag;
  ctx.beginPath();
  ctx.moveTo(level.flag.x, level.flag.y - 84);
  ctx.quadraticCurveTo(level.flag.x + 28, level.flag.y - 80 + wave, level.flag.x + 52, level.flag.y - 72);
  ctx.lineTo(level.flag.x, level.flag.y - 56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FINISH', level.flag.x - 24, level.flag.y + 22);
}

function drawStarLine(ctx, level) {
  if (!level.starLine) return;
  ctx.save();
  ctx.strokeStyle = '#f2a541';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(0, level.starLine);
  ctx.lineTo(WORLD_WIDTH, level.starLine);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#f2a541';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('★ STAR LINE — build up to here ★', 470, level.starLine - 10);
  ctx.restore();
}

function drawCloudLine(ctx, level) {
  if (!level.cloudLine) return;
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.moveTo(0, level.cloudLine);
  ctx.lineTo(WORLD_WIDTH, level.cloudLine);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText('☁ CLOUD LINE — lift the crate above here ☁', 420, level.cloudLine - 10);
  ctx.restore();
}

// The gold star crate on top of the Wrecking Yard tower: a big gold star
// drawn at the crate's live position, so it stays on the crate as it falls.
function drawStarCrate(ctx, game) {
  const star = (game.built || []).find((b) => b.part && b.part.star);
  if (!star || star.particles.length === 0) return;
  let x = 0;
  let y = 0;
  for (const p of star.particles) {
    x += p.x;
    y += p.y;
  }
  x /= star.particles.length;
  y /= star.particles.length;
  ctx.save();
  ctx.fillStyle = '#ffd94d';
  ctx.strokeStyle = '#a86f00';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? 26 : 11;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawConstraints(ctx, world) {
  for (const c of world.constraints) {
    const dx = c.b.x - c.a.x;
    const dy = c.b.y - c.a.y;
    const len = Math.hypot(dx, dy) || 1;
    if (c.material === 'rope') {
      const sag = Math.min(18, len * 0.08);
      const mx = (c.a.x + c.b.x) / 2;
      const my = (c.a.y + c.b.y) / 2 + sag;
      ctx.strokeStyle = COLOURS.rope;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(c.a.x, c.a.y);
      ctx.quadraticCurveTo(mx, my, c.b.x, c.b.y);
      ctx.stroke();
    } else if (c.material === 'steel') {
      ctx.strokeStyle = COLOURS.steel;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(c.a.x, c.a.y);
      ctx.lineTo(c.b.x, c.b.y);
      ctx.stroke();
    } else {
      const strain = c.strain || 0;
      ctx.strokeStyle = strain > 0.09 ? '#d94f2b' : COLOURS.wood;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.a.x, c.a.y);
      ctx.lineTo(c.b.x, c.b.y);
      ctx.stroke();
      ctx.strokeStyle = COLOURS.woodLight;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.a.x, c.a.y);
      ctx.lineTo(c.b.x, c.b.y);
      ctx.stroke();
      ctx.fillStyle = COLOURS.bolt;
      for (const p of [c.a, c.b]) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawParticles(ctx, world, time) {
  for (const p of world.particles) {
    if (p.kind === 'joint') continue;
    if (p.kind === 'balloon') {
      drawBalloon(ctx, p, time);
    } else if (p.kind === 'thruster') {
      drawThruster(ctx, p, time);
    } else if (p.kind === 'ball') {
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(p.x - 4, p.y - 5, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2c5f8f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'wheel') {
      ctx.fillStyle = p.colour;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'block') {
      ctx.fillStyle = '#caa06a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBalloon(ctx, p, time) {
  const sway = Math.sin(time * 2 + p.x * 0.02) * 3;
  ctx.strokeStyle = COLOURS.rope;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y + 8);
  ctx.lineTo(p.x + sway, p.y + 34);
  ctx.stroke();
  const gradient = ctx.createRadialGradient(p.x - 8, p.y - 10, 4, p.x, p.y, 26);
  gradient.addColorStop(0, '#ff8a94');
  gradient.addColorStop(1, p.colour);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.ellipse(p.x + sway * 0.3, p.y, 22, 26, sway * 0.01, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(p.x - 7 + sway * 0.3, p.y - 9, 6, 9, -0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawThruster(ctx, p, time) {
  ctx.fillStyle = COLOURS.thruster;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOURS.steelLight;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
  ctx.fill();
  const flicker = 14 + Math.sin(time * 40 + p.x) * 5 + Math.random() * 4;
  const gradient = ctx.createLinearGradient(p.x, p.y + 6, p.x, p.y + 12 + flicker);
  gradient.addColorStop(0, '#ffd94d');
  gradient.addColorStop(1, 'rgba(232,76,60,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(p.x - 6, p.y + 6);
  ctx.lineTo(p.x + 6, p.y + 6);
  ctx.lineTo(p.x, p.y + 14 + flicker);
  ctx.closePath();
  ctx.fill();
}

function drawEffects(ctx, game) {
  for (const puff of game.puffs) {
    ctx.fillStyle = `rgba(190,170,140,${puff.life})`;
    ctx.beginPath();
    ctx.arc(puff.x, puff.y, puff.size * (1.6 - puff.life), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const spark of game.sparks) {
    ctx.fillStyle = `rgba(255,${140 + Math.floor(spark.life * 80)},40,${spark.life})`;
    ctx.fillRect(spark.x - 2, spark.y - 2, 4, 4);
  }
}

function drawBuildGhost(ctx, game) {
  if (game.mode !== 'build' || !game.ghost) return;
  const ghost = game.ghost;
  ctx.save();
  ctx.globalAlpha = 0.75;
  if (ghost.type === 'beam' || ghost.type === 'rope') {
    ctx.strokeStyle = ghost.type === 'rope' ? COLOURS.rope : COLOURS.woodLight;
    ctx.lineWidth = ghost.type === 'rope' ? 2.5 : 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ghost.x1, ghost.y1);
    ctx.lineTo(ghost.x2, ghost.y2);
    ctx.stroke();
  } else {
    ctx.fillStyle = COLOURS.ghost;
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, ghost.type === 'wheel' ? 18 : ghost.type === 'ball' ? 14 : 20, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// Screen-space hint, drawn after the camera reset so it is always legible.
function drawGhostHint(ctx, game) {
  if (game.mode !== 'build' || !game.ghost) return;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('drag to place — click to drop a part', 24, 700);
}

function drawBanner(ctx, game) {
  if (!game.banner) return;
  const banner = game.banner;
  ctx.save();
  ctx.globalAlpha = Math.min(1, banner.life);
  ctx.fillStyle = 'rgba(20,28,40,0.82)';
  const width = 560;
  ctx.beginPath();
  ctx.roundRect((WORLD_WIDTH - width) / 2, 110, width, 110, 16);
  ctx.fill();
  ctx.fillStyle = banner.colour || '#ffd94d';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(banner.title, WORLD_WIDTH / 2, 160);
  ctx.fillStyle = '#fff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(banner.sub, WORLD_WIDTH / 2, 196);
  ctx.textAlign = 'left';
  ctx.restore();
}
