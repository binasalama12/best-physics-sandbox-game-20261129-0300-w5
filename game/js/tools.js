// The seven tools: pointer and keyboard interaction with the world.
import { makePlanet, makeWell, makeAsteroid, makeRocket, makeNode } from './bodies.js';
export const TOOLS = [
  { id: 'tether', label: '1 Tether', key: '1' },
  { id: 'planet', label: '2 Planet', key: '2' },
  { id: 'rocket', label: '3 Rocket', key: '3' },
  { id: 'asteroid', label: '4 Asteroid', key: '4' },
  { id: 'well', label: '5 Well', key: '5' },
  { id: 'grab', label: '6 Grab', key: '6' },
  { id: 'erase', label: '7 Erase', key: '7' },
];
export function bodyAt(world, x, y, pad = 8) {
  let best = null, bestD = 1e9;
  for (const b of world.bodies) { const d = Math.hypot(b.x - x, b.y - y); if (d < b.r + pad && d < bestD) { best = b; bestD = d; } }
  return best;
}
export function bindTools(canvas, world, state, synth, onChange) {
  const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) }; };
  canvas.addEventListener('pointerdown', (e) => {
    synth.ensure(); const p = pos(e); state.mouse = p; state.drag = p;
    const hit = bodyAt(world, p.x, p.y);
    if (state.tool === 'planet') { world.add(makePlanet(p.x, p.y)); synth.place(); }
    else if (state.tool === 'asteroid') { const a = world.add(makeAsteroid(p.x, p.y)); a.px -= 0.8; synth.place(); }
    else if (state.tool === 'well') {
      if (hit && hit.kind === 'well') { hit.on = !hit.on; synth.attach(); }
      else { world.add(makeWell(p.x, p.y)); synth.place(); }
    } else if (state.tool === 'erase') { if (hit) { world.remove(hit); synth.hit(); } }
    else if (state.tool === 'tether') {
      const target = hit || world.add(makeNode(p.x, p.y));
      if (!state.tetherFrom) { state.tetherFrom = target; }
      else if (state.tetherFrom !== target) { world.link(state.tetherFrom, target); synth.attach(); state.tetherFrom = null; }
    } else if (state.tool === 'grab') { state.grabbed = hit; }
    onChange();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pos(e); state.mouse = p;
    if (state.grabbed) { const b = state.grabbed; b.x = p.x; b.y = p.y; b.px = p.x; b.py = p.y; }
  });
  canvas.addEventListener('pointerup', (e) => {
    const p = pos(e);
    if (state.tool === 'rocket' && state.drag) {
      const dx = state.drag.x - p.x, dy = state.drag.y - p.y;
      if (Math.hypot(dx, dy) > 14) {
        const r = world.add(makeRocket(state.drag.x, state.drag.y));
        r.px = r.x - dx * 0.055; r.py = r.y - dy * 0.055; r.launched = true;
        state.lastRocket = r; synth.launch(); onChange();
      }
    }
    state.drag = null; state.grabbed = null;
  });
  window.addEventListener('keydown', (e) => {
    const t = TOOLS.find((x) => x.key === e.key);
    if (t) { state.tool = t.id; onChange(); }
    if (e.key === ' ') { e.preventDefault(); state.paused = !state.paused; onChange(); }
  });
}
