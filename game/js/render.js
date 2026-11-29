// All canvas drawing: starfield, glowing bodies, tethers, trails and sparks.
export function makeStars(W, H, rng) {
  const stars = [];
  for (let i = 0; i < 170; i++) stars.push({ x: rng() * W, y: rng() * H, r: rng() * 1.5 + 0.3, tw: rng() * 6.28 });
  return stars;
}
export function draw(ctx, world, stars, state, W, H) {
  ctx.save();
  ctx.fillStyle = '#04120d'; ctx.fillRect(0, 0, W, H);
  const grad = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, Math.max(W, H) * 0.7);
  grad.addColorStop(0, 'rgba(46,230,166,0.10)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  for (const s of stars) { ctx.globalAlpha = 0.45 + 0.35 * Math.sin(world.time * 1.4 + s.tw); ctx.fillStyle = '#d9fff1'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill(); }
  ctx.globalAlpha = 1;
  if (world.shake > 0) ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  for (const b of world.bodies) if (b.kind === 'well' && b.on) {
    ctx.strokeStyle = 'rgba(64,255,190,0.20)';
    for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r + k * 26 + Math.sin(world.time * 2 + k) * 3, 0, 6.29); ctx.stroke(); }
  }
  ctx.lineWidth = 3; ctx.shadowColor = '#ff9f43'; ctx.shadowBlur = 10;
  for (const l of world.links) {
    if (l.broken) continue;
    ctx.strokeStyle = '#ff9f43'; ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  for (const b of world.bodies) {
    if (b.trail.length > 2 && (b.kind === 'rocket' || b.kind === 'asteroid')) {
      ctx.strokeStyle = b.kind === 'rocket' ? 'rgba(94,255,196,0.55)' : 'rgba(255,190,90,0.30)'; ctx.lineWidth = 2; ctx.beginPath();
      b.trail.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    }
  }
  for (const b of world.bodies) drawBody(ctx, b, world.time);
  for (const sp of world.sparks) { ctx.globalAlpha = Math.max(0, sp.life); ctx.fillStyle = sp.color; ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4); }
  ctx.globalAlpha = 1;
  if (state.drag && state.tool === 'rocket') {
    ctx.strokeStyle = '#5effc4'; ctx.lineWidth = 3; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.moveTo(state.drag.x, state.drag.y); ctx.lineTo(state.mouse.x, state.mouse.y); ctx.stroke(); ctx.setLineDash([]);
  }
  if (state.tetherFrom) {
    ctx.strokeStyle = '#ffb066'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(state.tetherFrom.x, state.tetherFrom.y); ctx.lineTo(state.mouse.x, state.mouse.y); ctx.stroke();
  }
  ctx.restore();
  if (state.shot === 'cover') {
    ctx.fillStyle = '#eafff5'; ctx.font = '900 64px system-ui'; ctx.textAlign = 'center';
    ctx.shadowColor = '#2ee6a6'; ctx.shadowBlur = 26; ctx.fillText('COSMOFORGE', W / 2, 104);
    ctx.shadowBlur = 0; ctx.font = '600 24px system-ui'; ctx.fillStyle = '#8ff5cd'; ctx.fillText('G R A V I T Y   L A B', W / 2, 142);
  }
  if (state.banner) {
    ctx.fillStyle = 'rgba(4,32,22,0.88)'; ctx.fillRect(W / 2 - 280, 58, 560, 62);
    ctx.strokeStyle = '#2ee6a6'; ctx.strokeRect(W / 2 - 280, 58, 560, 62);
    ctx.fillStyle = '#c8ffe9'; ctx.font = '700 24px system-ui'; ctx.textAlign = 'center'; ctx.fillText(state.banner, W / 2, 97);
  }
}
function drawBody(ctx, b, time) {
  ctx.save(); ctx.translate(b.x, b.y);
  ctx.shadowBlur = 16;
  if (b.kind === 'planet') {
    ctx.shadowColor = '#2ee6a6';
    const g = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, 4, 0, 0, b.r);
    g.addColorStop(0, '#b8ffd9'); g.addColorStop(0.55, '#25b978'); g.addColorStop(1, '#0a5c3c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 6.29); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(220,255,238,0.5)'; ctx.beginPath(); ctx.arc(0, 0, b.r + 5, 0.4, 2.4); ctx.stroke();
  } else if (b.kind === 'well') {
    ctx.shadowColor = '#40ffbe'; ctx.fillStyle = b.on ? '#103d2c' : '#23302a';
    ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = b.on ? '#40ffbe' : '#5c6f66'; ctx.lineWidth = 3; ctx.stroke();
    ctx.rotate(time * 2); ctx.beginPath(); ctx.arc(b.r * 0.55, 0, 4, 0, 6.29); ctx.fillStyle = '#9fffd9'; ctx.fill();
  } else if (b.kind === 'asteroid') {
    ctx.shadowColor = '#ffb35c'; ctx.rotate(b.angle); ctx.fillStyle = '#8a6a4d';
    ctx.beginPath();
    for (let i = 0; i < b.jagged; i++) { const a = (i / b.jagged) * 6.29, rr = b.r * (0.78 + ((i * 37) % 10) / 28); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#e8b07a'; ctx.stroke();
  } else if (b.kind === 'rocket') {
    const vx = b.x - b.px, vy = b.y - b.py, ang = Math.hypot(vx, vy) > 0.2 ? Math.atan2(vy, vx) : -0.7;
    ctx.rotate(ang); ctx.shadowColor = '#5effc4'; ctx.fillStyle = '#eafff5';
    ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(-11, -9); ctx.lineTo(-6, 0); ctx.lineTo(-11, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#21c786'; ctx.beginPath(); ctx.arc(3, 0, 4.5, 0, 6.29); ctx.fill();
    if (b.launched) { ctx.fillStyle = '#ffb35c'; ctx.beginPath(); ctx.moveTo(-11, -4); ctx.lineTo(-24 - Math.random() * 9, 0); ctx.lineTo(-11, 4); ctx.closePath(); ctx.fill(); }
  } else {
    ctx.shadowColor = '#7dffd2'; ctx.fillStyle = '#dffef0'; ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#12805c'; ctx.beginPath(); ctx.arc(0, 0, b.r * 0.45, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}
