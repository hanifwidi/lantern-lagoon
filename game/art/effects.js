// Water effects: the float and its dips, bite rings, splash crowns and
// the breach burst. Particles are derived from the event tick with a
// hash, so a replayed frame splashes identically every time.

function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawFloat(ctx, x, y, dipPx, timeSec) {
  const bobY = y + Math.sin(timeSec * 2.3) * 2 + dipPx;
  // stem
  ctx.fillStyle = '#2c2c2c';
  ctx.fillRect(x - 1.5, bobY - 16, 3, 9);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(x, bobY - 17, 3, 0, Math.PI * 2); ctx.fill();
  // body: red top, white belly
  ctx.fillStyle = '#e8452c';
  ctx.beginPath(); ctx.arc(x, bobY, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fdf6ec';
  ctx.beginPath(); ctx.arc(x, bobY, 8, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, bobY, 8, 0, Math.PI * 2); ctx.stroke();
}

// Three expanding rings mark the real plunge — nothing else looks like it.
export function drawBiteRings(ctx, x, y, elapsedMs) {
  for (let i = 0; i < 3; i++) {
    const t = ((elapsedMs / 420) + i / 3) % 1;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - t)).toFixed(3) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, 10 + t * 46, (10 + t * 46) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawNibbleRipple(ctx, x, y, ageMs) {
  const t = Math.min(1, ageMs / 420);
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.45 * (1 - t)).toFixed(3) + ')';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 5 + t * 20, (5 + t * 20) * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// A splash burst anchored at (x, y): droplets on ballistic arcs,
// seeded by the event tick so replays match.
export function drawSplashBurst(ctx, x, y, ageTicks, seedTick, power = 1, count = 22) {
  const ageSec = ageTicks / 100;
  ctx.fillStyle = 'rgba(240,250,255,0.92)';
  for (let i = 0; i < count; i++) {
    const vx = (hash01(seedTick + i * 3) - 0.5) * 260 * power;
    const vy = -(90 + hash01(seedTick + i * 5) * 190) * power;
    const life = 0.32 + hash01(seedTick + i * 7) * 0.3;
    if (ageSec > life) continue;
    const px = x + vx * ageSec;
    const py = y + vy * ageSec + 300 * ageSec * ageSec;
    const r = 1.6 + hash01(seedTick + i * 11) * 2.4;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // crown ring at the base
  const ringT = Math.min(1, ageSec / 0.5);
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 * (1 - ringT)).toFixed(3) + ')';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 14 + ringT * 90 * power, (14 + ringT * 90 * power) * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// The breach: a wide sheet of water thrown up as the fish leaves and
// re-enters, 300px+ across at its fullest.
export function drawBreachAndSplash(ctx, fishX, surfaceY, breachT, seedTick) {
  const spread = Math.sin(Math.min(1, breachT) * Math.PI);
  const width = 120 + spread * 230;
  ctx.fillStyle = 'rgba(230,245,255,0.26)';
  ctx.beginPath();
  ctx.ellipse(fishX, surfaceY + 6, width / 2, 12 + spread * 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // crown spikes where the body breaks the surface
  ctx.fillStyle = 'rgba(240,250,255,0.45)';
  for (const side of [-1, 1]) {
    const cx = fishX + side * width * 0.3;
    ctx.beginPath();
    ctx.moveTo(cx - 22, surfaceY + 4);
    ctx.lineTo(cx, surfaceY - 12 - spread * 12);
    ctx.lineTo(cx + 22, surfaceY + 4);
    ctx.closePath();
    ctx.fill();
  }
  drawSplashBurst(ctx, fishX - width * 0.28, surfaceY, Math.round(breachT * 50), seedTick, 1.15, 16);
  drawSplashBurst(ctx, fishX + width * 0.28, surfaceY, Math.round(breachT * 50), seedTick + 40, 1.15, 16);
  // droplets raining off the fish
  ctx.fillStyle = 'rgba(240,250,255,0.85)';
  for (let i = 0; i < 14; i++) {
    const dx = (hash01(seedTick + i * 13) - 0.5) * width * 0.7;
    const dy = hash01(seedTick + i * 17) * 40 * spread;
    ctx.beginPath();
    ctx.arc(fishX + dx, surfaceY - 30 - dy, 2 + hash01(i) * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The departing wake when a bite is missed and the bait is stolen.
export function drawDepartingWake(ctx, x, y, ageTicks, dirSign) {
  const t = Math.min(1, ageTicks / 60);
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - t)).toFixed(3) + ')';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, y + 3);
  ctx.quadraticCurveTo(x + dirSign * 60 * t, y - 6, x + dirSign * 130 * t, y + 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + dirSign * 130 * t, y + 3, 16, 5, 0, 0, Math.PI * 2);
  ctx.stroke();
}
