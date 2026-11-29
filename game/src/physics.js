// Spanwright — the physics core: verlet particles, distance constraints that
// can snap under strain, static ground segments, and circle collisions.
// Nothing here knows about parts, levels or drawing; it only moves points.
import { GRAVITY, STEP, SUBSTEPS, CONSTRAINT_PASSES } from './config.js';

export function makeParticle(x, y, radius, mass, pinned) {
  return {
    x, y, px: x, py: y,
    radius: radius || 4,
    invMass: pinned ? 0 : 1 / (mass || 1),
    pinned: Boolean(pinned),
    ax: 0, ay: 0,
    kind: 'dot',
    colour: '#3a2c18',
  };
}

export function makeConstraint(a, b, kind, breakStrain) {
  const rest = Math.hypot(b.x - a.x, b.y - a.y);
  return { a, b, rest, kind, breakStrain: breakStrain ?? 0.14, broken: false, strain: 0 };
}

export class PhysicsWorld {
  constructor() {
    this.particles = [];
    this.constraints = [];
    this.segments = [];
    this.balloons = [];
    this.thrusters = [];
    this.wheels = [];
    this.time = 0;
    this.brokenCount = 0;
    this.breakEvents = [];
    this.impactEvents = [];
  }

  addParticle(particle) {
    this.particles.push(particle);
    return particle;
  }

  addConstraint(constraint) {
    this.constraints.push(constraint);
    return constraint;
  }

  addSegment(x1, y1, x2, y2) {
    const segment = { x1, y1, x2, y2 };
    this.segments.push(segment);
    return segment;
  }

  clearDynamics() {
    this.particles = [];
    this.constraints = [];
    this.balloons = [];
    this.thrusters = [];
    this.wheels = [];
    this.brokenCount = 0;
    this.breakEvents = [];
    this.impactEvents = [];
  }

  stepFrame() {
    const dt = STEP / SUBSTEPS;
    for (let s = 0; s < SUBSTEPS; s++) {
      this.integrate(dt);
      this.solveConstraints();
      this.collide();
    }
    this.time += STEP;
  }

  integrate(dt) {
    for (const p of this.particles) {
      if (p.pinned || p.invMass === 0) { p.px = p.x; p.py = p.y; continue; }
      let ax = p.ax;
      let ay = p.ay + GRAVITY;
      if (p.kind === 'balloon') ay -= GRAVITY * 10;
      if (p.kind === 'thruster') ay -= 4500;
      if (p.kind === 'ball') ay += 0;
      const vx = (p.x - p.px) * 0.999;
      const vy = (p.y - p.py) * 0.999;
      p.px = p.x;
      p.py = p.y;
      p.x += vx + ax * dt * dt;
      p.y += vy + ay * dt * dt;
      // Balloons and thrusters have a terminal rise speed: without it the
      // tow just accelerates forever and the whole rig leaves the sky.
      if (p.kind === 'balloon' || p.kind === 'thruster') {
        const maxUp = (p.kind === 'balloon' ? 300 : 380) * dt;
        if (p.py - p.y > maxUp) p.py = p.y + maxUp;
      }
      p.ax = 0;
      p.ay = 0;
    }
    for (const wheel of this.wheels) {
      if (!wheel.powered) continue;
      const hub = wheel.hub;
      const angle = wheel.speed * dt;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (const rim of wheel.rim) {
        const dx = rim.x - hub.x;
        const dy = rim.y - hub.y;
        const nx = hub.x + dx * cos - dy * sin;
        const ny = hub.y + dx * sin + dy * cos;
        rim.px = rim.x;
        rim.py = rim.y;
        rim.x = nx;
        rim.y = ny;
      }
      // Motor: nudge every particle of the wheel toward the cruising speed
      // together, so the spokes never feel the motor as a tug on one end.
      // Runs after the rim rotation, which resets the rim's previous position.
      const target = 3.5;
      const nudge = 0.4;
      for (const p of [hub, ...wheel.rim]) {
        const vx = p.x - p.px;
        if (vx < target) p.px -= Math.min(nudge, target - vx);
      }
    }
  }

  solveConstraints() {
    for (let pass = 0; pass < CONSTRAINT_PASSES; pass++) {
      for (const c of this.constraints) {
        if (c.broken) continue;
        const dx = c.b.x - c.a.x;
        const dy = c.b.y - c.a.y;
        const dist = Math.hypot(dx, dy) || 0.0001;
        const strain = Math.abs(dist - c.rest) / c.rest;
        c.strain = strain;
        if (pass === 0 && strain > c.breakStrain) {
          c.broken = true;
          this.brokenCount++;
          this.breakEvents.push({ x: (c.a.x + c.b.x) / 2, y: (c.a.y + c.b.y) / 2, kind: c.kind, material: c.material, rest: c.rest });
          continue;
        }
        if (c.kind === 'rope' && dist < c.rest) continue;
        const diff = (dist - c.rest) / dist;
        const total = c.a.invMass + c.b.invMass;
        if (total === 0) continue;
        const wa = c.a.invMass / total;
        const wb = c.b.invMass / total;
        const ox = dx * diff;
        const oy = dy * diff;
        c.a.x += ox * wa;
        c.a.y += oy * wa;
        c.b.x -= ox * wb;
        c.b.y -= oy * wb;
      }
    }
    this.constraints = this.constraints.filter((c) => !c.broken);
  }

  collideParticleSegment(p, x1, y1, x2, y2, thickness) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((p.x - x1) * dx + (p.y - y1) * dy) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = x1 + dx * t;
    const cy = y1 + dy * t;
    let ox = p.x - cx;
    let oy = p.y - cy;
    const dist = Math.hypot(ox, oy);
    const min = p.radius + thickness;
    if (dist < min && dist > 0.0001) {
      const push = (min - dist) / dist;
      ox *= push;
      oy *= push;
      p.x += ox;
      p.y += oy;
      const vx = p.x - p.px;
      const vy = p.y - p.py;
      const nx = ox / (min - dist || 1);
      const ny = oy / (min - dist || 1);
      const dot = vx * nx + vy * ny;
      if (dot < 0) {
        const impact = -dot;
        if (impact > 260) this.impactEvents.push({ x: p.x, y: p.y, strength: impact });
        p.px += nx * dot * 1.4;
        p.py += ny * dot * 1.4;
        p.px += (vx - nx * dot) * 0.03;
        p.py += (vy - ny * dot) * 0.03;
      }
    } else if (dist <= 0.0001) {
      p.y = cy - min;
    }
  }

  collide() {
    // Adjacency through constraints (two hops out), so a beam never collides
    // with the assembly it belongs to (see the plank loop below): a wheel's
    // rim is one hop from its hub, and the hub is one hop from the block
    // corner its strut ends at, so the rim must skip that strut too.
    const linked = new Map();
    const link = (a, b) => {
      if (!linked.has(a)) linked.set(a, new Set());
      linked.get(a).add(b);
    };
    for (const c of this.constraints) {
      if (c.broken) continue;
      link(c.a, c.b);
      link(c.b, c.a);
    }
    for (const [p, neighbours] of [...linked.entries()]) {
      for (const n of [...neighbours]) {
        for (const nn of linked.get(n) ?? []) {
          if (nn !== p) neighbours.add(nn);
        }
      }
    }
    for (const p of this.particles) {
      if (p.pinned) continue;
      for (const s of this.segments) {
        this.collideParticleSegment(p, s.x1, s.y1, s.x2, s.y2, 0);
      }
      // Beams are planks: anything that is not one of the beam's own joints
      // can stand, roll or rest on it. Without this a cart would fall
      // straight through its own bridge. Particles joined to either end of
      // the beam by any constraint are part of the same assembly (a wheel's
      // rim on its chassis beam, a block's corners on their struts), so they
      // are skipped too — otherwise the beam ejects its own assembly.
      for (const c of this.constraints) {
        if (c.broken || (c.material !== 'wood' && c.material !== 'steel')) continue;
        if (p === c.a || p === c.b) continue;
        if (linked.has(p) && (linked.get(p).has(c.a) || linked.get(p).has(c.b))) continue;
        this.collideParticleSegment(p, c.a.x, c.a.y, c.b.x, c.b.y, 3.5);
      }
    }
    const list = this.particles;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        const total = a.invMass + b.invMass;
        if (total === 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.radius + b.radius;
        const dist2 = dx * dx + dy * dy;
        if (dist2 >= min * min) continue;
        const dist = Math.sqrt(dist2);
        // Nearly coincident particles: separate along a fixed axis instead of
        // along a near-zero vector, which would fling them apart.
        const ux = dist < 0.5 ? 1 : dx / dist;
        const uy = dist < 0.5 ? 0 : dy / dist;
        const push = min - dist;
        const wa = a.invMass / total;
        const wb = b.invMass / total;
        a.x -= ux * push * wa;
        a.y -= uy * push * wa;
        b.x += ux * push * wb;
        b.y += uy * push * wb;
      }
    }
  }

  centreOf(points) {
    let x = 0;
    let y = 0;
    for (const p of points) { x += p.x; y += p.y; }
    return { x: x / points.length, y: y / points.length };
  }
}
