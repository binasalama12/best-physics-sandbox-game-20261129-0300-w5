// Seeded scenes, presets and challenge tracking for the gravity lab.
import { makePlanet, makeWell, makeAsteroid, makeRocket, makeNode, orbitVelocity } from './bodies.js';
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const CHALLENGES = [
  { id: 'slingshot', name: 'Slingshot Ace', hint: 'Launch a rocket that swings past 2 planets' },
  { id: 'truss', name: 'Truss Master', hint: 'Build 400px of tether that survives 5 seconds' },
  { id: 'demolition', name: 'Demolition', hint: 'Crash 5 asteroids into a planet or another body' },
];
export class ChallengeState {
  constructor() { this.reset(); }
  reset() { this.active = null; this.done = new Set(); this.passed = new Set(); this.hits = 0; this.holdTime = 0; this.banner = ''; }
  start(id) { this.active = id; this.passed = new Set(); this.hits = 0; this.holdTime = 0; this.banner = ''; }
  isDone(id) { return this.done.has(id); }
}
function clear(world) { world.bodies = []; world.links = []; world.sparks = []; }
export function loadPreset(world, name, W, H, rng) {
  clear(world);
  const cx = W / 2, cy = H / 2;
  if (name === 'orbital') {
    const p = world.add(makePlanet(cx, cy, 38));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, d = 130 + rng() * 170;
      const rock = world.add(makeAsteroid(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 8 + rng() * 7));
      orbitVelocity(world, rock, cx, cy);
    }
    world.add(makeWell(cx - 330, cy - 190));
  } else if (name === 'slingshot') {
    world.add(makePlanet(cx - 170, cy - 60, 32));
    world.add(makePlanet(cx + 190, cy + 70, 36));
    const r = world.add(makeRocket(cx - 430, cy + 130));
    r.px = r.x - 3.4; r.py = r.y + 1.1; r.launched = true;
    for (let i = 0; i < 3; i++) { const t = world.add(makeNode(cx + 330, cy - 140 + i * 46)); t.static = i === 1; }
    world.links.push({ a: world.bodies[3], b: world.bodies[4], rest: 46, broken: false }, { a: world.bodies[4], b: world.bodies[5], rest: 46, broken: false });
  } else if (name === 'debris') {
    world.add(makePlanet(cx + 240, cy, 30));
    for (let i = 0; i < 26; i++) {
      const rock = world.add(makeAsteroid(80 + rng() * (W - 160), 80 + rng() * (H - 160), 6 + rng() * 9));
      rock.px -= (rng() - 0.5) * 1.6; rock.py -= (rng() - 0.5) * 1.6;
    }
  } else if (name === 'station') {
    world.add(makePlanet(cx, cy, 30));
    const nodes = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      nodes.push(world.add(makeNode(cx + Math.cos(a) * 170, cy + Math.sin(a) * 170)));
    }
    for (let i = 0; i < nodes.length; i++) world.link(nodes[i], nodes[(i + 1) % nodes.length]);
    for (let i = 0; i < nodes.length; i += 2) { const hub = world.add(makeNode(cx, cy - 0)); hub.static = true; world.link(nodes[i], hub); }
    for (const n of nodes) orbitVelocity(world, n, cx, cy);
  }
}
export function stageShot(world, mode, W, H, rng) {
  if (mode === 'cover' || mode === 'flight') loadPreset(world, 'orbital', W, H, rng);
  if (mode === 'build' || mode === 'collapse') loadPreset(world, 'station', W, H, rng);
  if (mode === 'flight') {
    world.bodies = world.bodies.filter((b) => b.kind !== 'well');
    const r = world.add(makeRocket(W * 0.3, H * 0.62));
    r.px = r.x - 4.6; r.py = r.y + 1.7; r.launched = true;
    for (let i = 0; i < 26; i++) world.step(1 / 60);
    return;
  }
  if (mode === 'collapse') {
    world.links.forEach((l, i) => { if (i % 3 === 0) l.broken = true; });
    for (const b of world.bodies) if (b.kind === 'node' && !b.static) { b.px += (rng() - 0.5) * 2; }
    for (let i = 0; i < 55; i++) world.step(1 / 60);
    return;
  }
  for (let i = 0; i < 40; i++) world.step(1 / 60);
}
