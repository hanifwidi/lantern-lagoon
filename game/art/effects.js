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

// The breach: one irregular splash where the body breaks the surface.
// It is painted in two layers — shadow and foam arcs on the water
// first, then (after the fish) a torn crown and droplets thrown
// 20–85px up, so the spray reads in front of the body it burst from.
// A single torn patch of water, never two matching fountains.
export function drawBreachAndSplash(ctx, fishX, surfaceY, breachT, seedTick) {
  const spread = Math.sin(Math.min(1, breachT) * Math.PI);

  // soft dark shadow of the airborne fish, 260px wide
  ctx.fillStyle = 'rgba(4,12,22,0.22)';
  ctx.beginPath();
  ctx.ellipse(fishX + 14, surfaceY + 16, 130, 12 + spread * 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // three asymmetric broken foam arcs around the tear
  ctx.strokeStyle = '#BCEBEE';
  ctx.lineCap = 'round';
  const arcs = [
    { cx: fishX - 52, cy: surfaceY + 8, rx: 98, ry: 16, a0: 0.15, a1: 2.5, w: 4, alpha: 0.85 },
    { cx: fishX + 58, cy: surfaceY + 12, rx: 132, ry: 20, a0: 2.9, a1: 5.6, w: 3.6, alpha: 0.7 },
    { cx: fishX + 2, cy: surfaceY + 5, rx: 62, ry: 11, a0: 3.4, a1: 6.0, w: 3.2, alpha: 0.95 },
  ];
  for (const arc of arcs) {
    ctx.globalAlpha = arc.alpha * (0.45 + spread * 0.55);
    ctx.lineWidth = arc.w;
    ctx.beginPath();
    ctx.ellipse(arc.cx, arc.cy, arc.rx * (0.6 + spread * 0.4), arc.ry, 0, arc.a0, arc.a1);
    ctx.stroke();
    // a short detached dash keeps each arc reading as broken foam
    ctx.beginPath();
    ctx.ellipse(arc.cx, arc.cy, arc.rx * (0.6 + spread * 0.4), arc.ry, 0, arc.a1 + 0.35, arc.a1 + 0.8);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  void seedTick;
}

// The front half of the breach, painted over the fish: foam boiling
// along the waterline where the body tore through, a ragged crown
// sheet, and droplets in the air.
export function drawBreachForeground(ctx, fishX, surfaceY, breachT, seedTick) {
  const spread = Math.sin(Math.min(1, breachT) * Math.PI);
  // Splash origin spans roughly fishX-50 .. fishX+106 at the surface.
  const originX = fishX - 50;
  const originW = 156;

  // overlapping foam blobs boiling at the waterline, denser toward
  // the head side, overlapping the belly where it still touches
  for (let i = 0; i < 11; i++) {
    const bx = originX + (i / 10) * originW + (hash01(seedTick + i * 7) - 0.5) * 16;
    const lean = 1 - Math.abs(i / 10 - 0.6) * 0.85;
    const bh = (8 + hash01(seedTick + i * 11) * 20) * spread * lean;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(188,235,238,0.85)' : 'rgba(240,250,255,0.8)';
    ctx.beginPath();
    ctx.ellipse(bx, surfaceY + 4 - bh * 0.35, 15 + hash01(seedTick + i * 5) * 15, 6 + bh * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ragged crown: a single torn sheet of water, peaks all different
  ctx.fillStyle = 'rgba(242,251,255,0.72)';
  ctx.beginPath();
  ctx.moveTo(originX - 8, surfaceY + 6);
  const peaks = 7;
  for (let i = 0; i <= peaks; i++) {
    const px = originX + (i / peaks) * originW;
    const peakH = (12 + hash01(seedTick + i * 13) * 30) * spread * (1 - Math.abs(i / peaks - 0.58) * 0.7);
    ctx.lineTo(px, surfaceY - peakH);
    if (i < peaks) {
      const vx = originX + ((i + 0.5) / peaks) * originW;
      ctx.lineTo(vx, surfaceY - peakH * 0.3);
    }
  }
  ctx.lineTo(originX + originW + 10, surfaceY + 6);
  ctx.closePath();
  ctx.fill();

  // droplets thrown up off the tear, 20–85px, radius 2–6px
  ctx.fillStyle = 'rgba(242,251,255,0.95)';
  for (let i = 0; i < 24; i++) {
    const dx = hash01(seedTick + i * 3) * originW - 4;
    const rise = (20 + hash01(seedTick + i * 5) * 65) * spread;
    const drift = (hash01(seedTick + i * 7) - 0.38) * 34 * breachT;
    const r = 2 + hash01(seedTick + i * 11) * 4;
    ctx.beginPath();
    ctx.arc(originX + dx + drift, surfaceY - rise, r, 0, Math.PI * 2);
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
