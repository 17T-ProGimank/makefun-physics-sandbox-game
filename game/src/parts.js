// Spanwright — parts: the buildable pieces and how each one becomes particles
// and constraints in the physics world. A part record is plain data, so undo,
// reset and screenshot presets all rebuild the same world from the same list.
import { COSTS, WORLD_HEIGHT } from './config.js';
import { makeParticle, makeConstraint } from './physics.js';

export function partCost(type) {
  return COSTS[type] || 1;
}

export function totalCost(parts) {
  return parts.reduce((sum, part) => sum + partCost(part.type), 0);
}

// Find (or create) the small joint particle nearest a point, so beams share joints.
// Any nearby particle counts as a joint — a wheel hub, a block corner, an
// existing joint — so a beam never spawns a second particle on top of one
// that is already there (two coincident particles blow each other apart).
export function jointAt(world, x, y) {
  let bestJoint = null;
  let bestAny = null;
  let bestJointDist = 14;
  let bestAnyDist = 14;
  for (const p of world.particles) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (p.kind === 'joint' && d < bestJointDist) { bestJoint = p; bestJointDist = d; }
    if (d < bestAnyDist) { bestAny = p; bestAnyDist = d; }
  }
  if (bestJoint) return bestJoint;
  if (bestAny) return bestAny;
  const joint = makeParticle(x, y, 4, 1, false);
  joint.kind = 'joint';
  world.addParticle(joint);
  return joint;
}

export function buildPartsIntoWorld(world, parts) {
  world.clearDynamics();
  const built = [];
  for (const part of parts) {
    built.push(buildOnePart(world, part));
  }
  return built;
}

export function buildOnePart(world, part) {
  switch (part.type) {
    case 'beam': {
      const a = jointAt(world, part.x1, part.y1);
      const b = jointAt(world, part.x2, part.y2);
      // A beam end that rests on the ground is a foundation: it anchors.
      // Only pure joints anchor — never a wheel hub or block corner that
      // jointAt happened to reuse.
      for (const joint of [a, b]) {
        if (joint.kind === 'joint' && joint.y >= 636) {
          joint.pinned = true;
          joint.invMass = 0;
        }
      }
      const c = makeConstraint(a, b, 'beam', 0.16);
      c.material = 'wood';
      world.addConstraint(c);
      return { part, particles: [a, b], constraints: [c] };
    }
    case 'rope': {
      const a = jointAt(world, part.x1, part.y1);
      const b = jointAt(world, part.x2, part.y2);
      const c = makeConstraint(a, b, 'rope', 0.3);
      c.material = 'rope';
      world.addConstraint(c);
      return { part, particles: [a, b], constraints: [c] };
    }
    case 'block': {
      const half = 18;
      // Corners reuse any particle already sitting there, so two blocks
      // stacked flush share their touching corners instead of spawning a
      // second particle on top of the first (which would blow apart).
      const cornerAt = (x, y) => {
        for (const p of world.particles) {
          if (Math.hypot(p.x - x, p.y - y) < 8) return p;
        }
        const p = makeParticle(x, y, 5, 1, false);
        p.kind = 'block';
        p.colour = '#c98f3d';
        world.addParticle(p);
        return p;
      };
      const corners = [
        cornerAt(part.x - half, part.y - half),
        cornerAt(part.x + half, part.y - half),
        cornerAt(part.x + half, part.y + half),
        cornerAt(part.x - half, part.y + half),
      ];
      for (const p of corners) { p.kind = 'block'; p.colour = '#c98f3d'; }
      const links = [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3]];
      const cons = links.map(([i, j]) => {
        const c = makeConstraint(corners[i], corners[j], 'beam', 0.16);
        c.material = 'wood';
        world.addConstraint(c);
        return c;
      });
      return { part, particles: corners, constraints: cons };
    }
    case 'wheel': {
      const hub = makeParticle(part.x, part.y, 6, 2, false);
      hub.kind = 'wheel';
      hub.colour = '#5d6b7a';
      world.addParticle(hub);
      const rim = [];
      for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const p = makeParticle(part.x + Math.cos(angle) * 17, part.y + Math.sin(angle) * 17, 5, 1, false);
        p.kind = 'wheel';
        p.colour = '#2f3a46';
        world.addParticle(p);
        rim.push(p);
      }
      const cons = [];
      for (const p of rim) {
        const c = makeConstraint(hub, p, 'beam', 0.6);
        c.material = 'steel';
        world.addConstraint(c);
        cons.push(c);
      }
      for (let i = 0; i < 12; i++) {
        const c = makeConstraint(rim[i], rim[(i + 1) % 12], 'beam', 0.6);
        c.material = 'steel';
        world.addConstraint(c);
        cons.push(c);
      }
      const wheel = { hub, rim, powered: true, speed: part.speed || 2.4 };
      world.wheels.push(wheel);
      return { part, particles: [hub, ...rim], constraints: cons, wheel };
    }
    case 'balloon': {
      const anchor = nearestParticle(world, part.x, part.y, 90);
      const balloon = makeParticle(part.x, part.y - 34, 10, 2, false);
      balloon.kind = 'balloon';
      balloon.colour = part.colour || '#e84c5a';
      world.addParticle(balloon);
      const cons = [];
      if (anchor) {
        const c = makeConstraint(balloon, anchor, 'rope', 0.6);
        c.material = 'rope';
        world.addConstraint(c);
        cons.push(c);
      }
      world.balloons.push(balloon);
      return { part, particles: [balloon], constraints: cons };
    }
    case 'thruster': {
      const anchor = nearestParticle(world, part.x, part.y, 70);
      const jet = makeParticle(part.x, part.y, 7, 1, false);
      jet.kind = 'thruster';
      jet.colour = '#3d4a5c';
      world.addParticle(jet);
      const cons = [];
      if (anchor) {
        const c = makeConstraint(jet, anchor, 'beam', 0.3);
        c.material = 'steel';
        world.addConstraint(c);
        cons.push(c);
      }
      world.thrusters.push(jet);
      return { part, particles: [jet], constraints: cons };
    }
    case 'ball': {
      const ball = makeParticle(part.x, part.y, 14, 3, false);
      ball.kind = 'ball';
      ball.colour = '#4a90d9';
      world.addParticle(ball);
      return { part, particles: [ball], constraints: [] };
    }
    default:
      return { part, particles: [], constraints: [] };
  }
}

export function nearestParticle(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const p of world.particles) {
    if (p.kind === 'balloon') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) { best = p; bestDist = d; }
  }
  return best;
}

// Remove every particle/constraint that belongs only to parts touching a point.
export function eraseAt(world, parts, x, y) {
  let removed = false;
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    if (partHits(part, x, y)) {
      parts.splice(i, 1);
      removed = true;
    }
  }
  if (removed) buildPartsIntoWorld(world, parts);
  return removed;
}

function partHits(part, x, y) {
  switch (part.type) {
    case 'beam':
    case 'rope': {
      const dx = part.x2 - part.x1;
      const dy = part.y2 - part.y1;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((x - part.x1) * dx + (y - part.y1) * dy) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      return Math.hypot(x - (part.x1 + dx * t), y - (part.y1 + dy * t)) < 16;
    }
    default:
      return Math.hypot(x - part.x, y - part.y) < 30;
  }
}

export function clampToWorld(x, y) {
  return {
    x: Math.max(10, Math.min(1270, x)),
    y: Math.max(10, Math.min(WORLD_HEIGHT - 10, y)),
  };
}
