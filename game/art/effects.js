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
// It is painted in two layers — the fish's surface shadow and two
// broken foam crescents on the water first, then (after the fish) a
// front crescent overlapping the belly and spray thrown toward the
// tail, so the burst reads as torn water, never as bubbles.
export function drawBreachAndSplash(ctx, fishX, surfaceY, breachT, seedTick) {
  const spread = Math.sin(Math.min(1, breachT) * Math.PI);

  // the airborne fish's shadow on the surface: 235x26px at 24%
  ctx.fillStyle = 'rgba(4,12,22,0.24)';
  ctx.beginPath();
  ctx.ellipse(fishX + 6, surfaceY + 10, 117.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // two overlapping crescents of broken foam around the tear,
  // segments all different lengths so the ring never closes
  ctx.strokeStyle = '#C9F3F5';
  ctx.lineCap = 'round';
  const crescents = [
    {
      cx: fishX - 16, cy: surfaceY + 6, rx: 118, ry: 15,
      segments: [[0.15, 1.7, 5, 0.8], [2.05, 3.4, 4, 0.65], [3.9, 5.2, 3.4, 0.72]],
    },
    {
      cx: fishX + 30, cy: surfaceY + 12, rx: 90, ry: 11,
      segments: [[2.8, 4.6, 4.2, 0.68], [5.0, 6.1, 3.4, 0.78]],
    },
  ];
  for (const crescent of crescents) {
    for (const [a0, a1, w, alpha] of crescent.segments) {
      ctx.globalAlpha = alpha * (0.5 + spread * 0.5);
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.ellipse(crescent.cx, crescent.cy, crescent.rx * (0.72 + spread * 0.28), crescent.ry, 0, a0, a1);
      ctx.stroke();
    }
  }
  // short detached foam dashes trailing toward the tail side
  for (let i = 0; i < 5; i++) {
    const dx = fishX - 60 - i * 22 - hash01(seedTick + i * 9) * 14;
    const dy = surfaceY + 8 + hash01(seedTick + i * 4) * 10;
    ctx.globalAlpha = 0.5 * (0.5 + spread * 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(dx, dy, 10 + hash01(seedTick + i * 6) * 12, 3.4, 0, 0.2, 2.6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// The front half of the breach, painted over the fish: a foam
// crescent crossing the belly where it still touches the water, thin
// foam patches at the waterline, and spray drifting toward the tail.
export function drawBreachForeground(ctx, fishX, surfaceY, breachT, seedTick) {
  const spread = Math.sin(Math.min(1, breachT) * Math.PI);
  // Splash origin spans fishX-74 .. fishX+126 at the surface.
  const originX = fishX - 74;
  const originW = 200;

  // front crescent over the belly's waterline, broken like the back one
  ctx.strokeStyle = '#C9F3F5';
  ctx.lineCap = 'round';
  const front = [[0.4, 2.2, 4.5, 0.8], [2.6, 3.6, 3.6, 0.68]];
  for (const [a0, a1, w, alpha] of front) {
    ctx.globalAlpha = alpha * (0.5 + spread * 0.5);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.ellipse(fishX + 8, surfaceY + 8, 104 * (0.72 + spread * 0.28), 13, 0, a0, a1);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // thin foam patches boiling flat at the waterline
  for (let i = 0; i < 7; i++) {
    const bx = originX + (i / 6) * originW + (hash01(seedTick + i * 7) - 0.5) * 18;
    ctx.fillStyle = 'rgba(201,243,245,' + (0.45 + hash01(seedTick + i * 3) * 0.2).toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(bx, surfaceY + 3 + hash01(seedTick + i * 5) * 5, 16 + hash01(seedTick + i * 11) * 16, 3.5 + hash01(seedTick + i * 13) * 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // spray: 18 droplets thrown up and toward the tail (left), kept
  // lower on the head side so the eye and line stay clear
  ctx.fillStyle = 'rgba(242,251,255,0.9)';
  for (let i = 0; i < 18; i++) {
    const dx = hash01(seedTick + i * 3) * originW;
    let rise = (16 + hash01(seedTick + i * 5) * 54) * spread;
    if (dx > 150) rise *= 0.55;
    const drift = -(8 + hash01(seedTick + i * 7) * 38) * breachT + (hash01(seedTick + i * 17) - 0.5) * 10;
    const r = 1.2 + hash01(seedTick + i * 11) * 1.3;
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
