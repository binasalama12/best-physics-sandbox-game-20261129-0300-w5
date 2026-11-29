// Cosmoforge engine: a small Verlet integrator with distance constraints,
// point-mass gravity with softening, and circle collision response.
export class World {
  constructor() {
    this.bodies = [];
    this.links = [];
    this.sparks = [];
    this.time = 0;
    this.onHit = null;
    this.shake = 0;
  }
  add(body) { this.bodies.push(body); return body; }
  remove(body) {
    this.bodies = this.bodies.filter((b) => b !== body);
    this.links = this.links.filter((l) => l.a !== body && l.b !== body);
  }
  link(a, b, rest) {
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    const item = { a, b, rest: rest ?? d, broken: false };
    this.links.push(item);
    return item;
  }
  gravityAt(x, y) {
    let gx = 0, gy = 0;
    for (const s of this.bodies) {
      const isSource = s.kind === 'planet' || (s.kind === 'well' && s.on);
      if (!isSource) continue;
      const dx = s.x - x, dy = s.y - y;
      const d2 = dx * dx + dy * dy + s.soft * s.soft;
      const d = Math.sqrt(d2);
      const f = (s.g * s.mass) / d2;
      gx += (dx / d) * f; gy += (dy / d) * f;
    }
    return { gx, gy };
  }
  step(dt) {
    const sub = 3, h = dt / sub;
    for (let s = 0; s < sub; s++) this.substep(h);
    this.time += dt;
    for (const sp of this.sparks) { sp.x += sp.vx; sp.y += sp.vy; sp.life -= dt * 2.2; }
    this.sparks = this.sparks.filter((sp) => sp.life > 0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
  }
  substep(h) {
    for (const b of this.bodies) {
      if (b.static) { b.px = b.x; b.py = b.y; continue; }
      const vx = (b.x - b.px) * 0.999, vy = (b.y - b.py) * 0.999;
      const { gx, gy } = this.gravityAt(b.x, b.y);
      b.px = b.x; b.py = b.y;
      b.x += vx + gx * h * h * 60;
      b.y += vy + gy * h * h * 60;
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 42) b.trail.shift();
      b.angle += b.spin * h;
    }
    for (let it = 0; it < 5; it++) {
      for (const l of this.links) {
        if (l.broken) continue;
        const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const diff = (d - l.rest) / d * 0.5;
        const wa = l.a.static ? 0 : 1, wb = l.b.static ? 0 : 1, w = wa + wb;
        if (!w) continue;
        l.a.x += dx * diff * (wa / w) * 2; l.a.y += dy * diff * (wa / w) * 2;
        l.b.x -= dx * diff * (wb / w) * 2; l.b.y -= dy * diff * (wb / w) * 2;
      }
      this.collide();
    }
  }
  collide() {
    const bs = this.bodies;
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], b = bs[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const min = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2), push = (min - d) / d;
      const wa = a.static ? 0 : 1 / a.mass, wb = b.static ? 0 : 1 / b.mass, w = wa + wb;
      if (!w) continue;
      a.x -= dx * push * (wa / w); a.y -= dy * push * (wa / w);
      b.x += dx * push * (wb / w); b.y += dy * push * (wb / w);
      const speed = Math.hypot((a.x - a.px) - (b.x - b.px), (a.y - a.py) - (b.y - b.py));
      if (speed > 2.6) this.shake = Math.min(9, this.shake + speed * 0.55);
      if (speed > 1.1 && this.onHit) this.onHit(a, b, (a.x + b.x) / 2, (a.y + b.y) / 2, speed);
    }
  }
  burst(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 2.6;
      this.sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.6, color });
    }
  }
  totalLinkLength() {
    return this.links.filter((l) => !l.broken).reduce((sum, l) => sum + Math.hypot(l.a.x - l.b.x, l.a.y - l.b.y), 0);
  }
}
export function setVelocity(b, vx, vy) { b.px = b.x - vx / 60; b.py = b.y - vy / 60; }
export function velocityOf(b) { return { vx: (b.x - b.px) * 60, vy: (b.y - b.py) * 60 }; }
