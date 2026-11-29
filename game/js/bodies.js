// Factories for every body kind that can live in the gravity lab.
let nextId = 1;
function base(kind, x, y, r, mass) {
  return { id: nextId++, kind, x, y, px: x, py: y, r, mass, static: false, g: 0, soft: 26, trail: [], angle: Math.random() * 6.28, spin: 0, hue: 160 };
}
export function makePlanet(x, y, r = 34) {
  const b = base('planet', x, y, r, r * r * 0.09);
  b.static = true; b.g = 0.55; b.hue = 152; b.soft = 40;
  return b;
}
export function makeWell(x, y) {
  const b = base('well', x, y, 20, 2600);
  b.static = true; b.g = 0.72; b.on = true; b.hue = 174; b.soft = 34;
  return b;
}
export function makeAsteroid(x, y, r = 11) {
  const b = base('asteroid', x, y, r, r * 0.6);
  b.hue = 38 + Math.random() * 22; b.spin = (Math.random() - 0.5) * 2; b.jagged = 5 + (Math.random() * 3 | 0);
  return b;
}
export function makeRocket(x, y) {
  const b = base('rocket', x, y, 13, 1.2);
  b.hue = 158; b.launched = false; b.fuel = 1;
  return b;
}
export function makeNode(x, y) {
  const b = base('node', x, y, 9, 0.8);
  b.hue = 168;
  return b;
}
export function orbitVelocity(world, body, cx, cy) {
  const dx = body.x - cx, dy = body.y - cy;
  const d = Math.hypot(dx, dy) || 1;
  const { gx, gy } = world.gravityAt(body.x, body.y);
  const g = Math.hypot(gx, gy);
  const speed = Math.sqrt(Math.max(0.05, g * d)) * 9.2;
  body.px = body.x + (dy / d) * speed / 60;
  body.py = body.y - (dx / d) * speed / 60;
}
