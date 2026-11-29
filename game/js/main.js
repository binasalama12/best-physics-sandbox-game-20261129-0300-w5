// Boot, HUD wiring, the fixed-step loop, challenges and screenshot staging.
import { World } from './engine.js';
import { Synth } from './audio.js';
import { draw, makeStars } from './render.js';
import { TOOLS, bindTools } from './tools.js';
import { CHALLENGES, ChallengeState, loadPreset, mulberry32, stageShot } from './scenes.js';
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1);
const rng = mulberry32(seed);
const world = new World();
const synth = new Synth();
const challenges = new ChallengeState();
const state = { tool: 'tether', paused: false, mouse: { x: 0, y: 0 }, drag: null, grabbed: null, tetherFrom: null, banner: '', shot: params.get('shot') || '', lastRocket: null };
const stars = makeStars(W, H, mulberry32(seed + 77));
const $ = (id) => document.getElementById(id);
function banner(text) { state.banner = text; challenges.banner = text; if (text) setTimeout(() => { if (state.banner === text) state.banner = ''; }, 3600); }
world.onHit = (a, b, x, y, speed) => {
  world.burst(x, y, 7, a.kind === 'planet' || b.kind === 'planet' ? '#5effc4' : '#ffb35c');
  synth.hit();
  if (challenges.active === 'demolition' && (a.kind === 'asteroid' || b.kind === 'asteroid')) {
    challenges.hits++;
    if (challenges.hits >= 5) completeChallenge('demolition');
  }
};
function completeChallenge(id) {
  if (challenges.done.has(id)) return;
  challenges.done.add(id); challenges.active = null; synth.win();
  banner('Challenge complete: ' + CHALLENGES.find((c) => c.id === id).name + '!');
  refreshHud();
}
function checkChallenges(dt) {
  if (state.lastRocket && challenges.active === 'slingshot') {
    for (const b of world.bodies) if (b.kind === 'planet' && Math.hypot(b.x - state.lastRocket.x, b.y - state.lastRocket.y) < b.r + 90) challenges.passed.add(b.id);
    if (challenges.passed.size >= 2) completeChallenge('slingshot');
  }
  if (challenges.active === 'truss') {
    if (world.totalLinkLength() >= 400) { challenges.holdTime += dt; if (challenges.holdTime >= 5) completeChallenge('truss'); }
    else challenges.holdTime = 0;
  }
}
function buildHud() {
  const bar = $('tools');
  for (const t of TOOLS) { const btn = document.createElement('button'); btn.textContent = t.label; btn.dataset.tool = t.id; btn.onclick = () => { state.tool = t.id; refreshHud(); }; bar.appendChild(btn); }
  const presets = [['orbital', 'Orbital System'], ['slingshot', 'Slingshot Range'], ['debris', 'Debris Field'], ['station', 'Space Station']];
  for (const [id, label] of presets) { const btn = document.createElement('button'); btn.textContent = label; btn.onclick = () => { loadPreset(world, id, W, H, mulberry32(seed + world.bodies.length + 5)); state.lastRocket = world.bodies.find((b) => b.kind === 'rocket') || null; refreshHud(); }; $('presets').appendChild(btn); }
  for (const c of CHALLENGES) { const btn = document.createElement('button'); btn.textContent = c.name; btn.title = c.hint; btn.onclick = () => { challenges.start(c.id); banner(c.name + ' — ' + c.hint); refreshHud(); }; $('challenges').appendChild(btn); }
  $('pauseBtn').onclick = () => { state.paused = !state.paused; refreshHud(); };
  $('resetBtn').onclick = () => { loadPreset(world, 'orbital', W, H, mulberry32(seed)); challenges.reset(); state.banner = ''; refreshHud(); };
  $('soundBtn').onclick = () => { synth.muted = !synth.muted; refreshHud(); };
}
function refreshHud() {
  document.querySelectorAll('#tools button').forEach((b) => b.classList.toggle('active', b.dataset.tool === state.tool));
  $('pauseBtn').textContent = state.paused ? 'Resume' : 'Pause';
  $('soundBtn').textContent = synth.muted ? 'Sound: Off' : 'Sound: On';
  const active = CHALLENGES.find((c) => c.id === challenges.active);
  let progress = '';
  if (active && active.id === 'demolition') progress = ' · Hits: ' + challenges.hits + ' / 5';
  if (active && active.id === 'slingshot') progress = ' · Planets passed: ' + challenges.passed.size + ' / 2';
  if (active && active.id === 'truss') progress = ' · Tether: ' + Math.round(world.totalLinkLength()) + ' / 400px · Hold: ' + challenges.holdTime.toFixed(1) + ' / 5s';
  $('challengeStatus').textContent = active ? 'Active: ' + active.name + progress : 'Challenges done: ' + challenges.done.size + ' / 3';
}
buildHud();
if (state.shot) stageShot(world, state.shot, W, H, mulberry32(seed));
else loadPreset(world, 'orbital', W, H, mulberry32(seed));
bindTools(canvas, world, state, synth, refreshHud);
refreshHud();
function emitExhaust() {
  for (const b of world.bodies) {
    if (b.kind !== 'rocket' || !b.launched) continue;
    const vx = b.x - b.px, vy = b.y - b.py;
    if (Math.hypot(vx, vy) < 0.4) continue;
    world.sparks.push({ x: b.x - vx * 2.2, y: b.y - vy * 2.2, vx: -vx * 0.3 + (Math.random() - 0.5), vy: -vy * 0.3 + (Math.random() - 0.5), life: 0.55, color: '#ffb35c' });
  }
}
let last = performance.now(), acc = 0, frames = 0, fpsAt = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt; frames++;
  if (now - fpsAt >= 500) { $('stats').textContent = 'Bodies: ' + world.bodies.length + ' · Tethers: ' + world.links.filter((l) => !l.broken).length + ' · FPS: ' + Math.round(frames * 1000 / (now - fpsAt)); frames = 0; fpsAt = now; if (challenges.active) refreshHud(); }
  if (!state.paused) { while (acc >= 1 / 60) { world.step(1 / 60); emitExhaust(); checkChallenges(1 / 60); acc -= 1 / 60; } }
  draw(ctx, world, stars, state, W, H);
}
requestAnimationFrame(loop);
