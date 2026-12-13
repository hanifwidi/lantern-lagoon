// Painting the mangrove lagoon: dusk sky by light phase, tree line,
// the pier and its lanterns. The horizon sits high so the water owns
// most of the frame and the hooked fish is the brightest thing in it.

export const VIEW = { w: 1280, h: 800, horizon: 245 };
export const PIER = { deckY: 472, deckRight: 336, anglerX: 168, lanternX: 308, lanternY: 330 };

// Sky palettes per phase: [top, mid, horizon, waterTop, waterDeep]
const SKIES = [
  ['#6fb6e8', '#f6c26e', '#ffd9a0', '#3f8ea6', '#1c5a74'],
  ['#5468b4', '#e8845a', '#ffb37a', '#397d96', '#174e66'],
  ['#26355f', '#6d548c', '#e08a64', '#2b5c7c', '#113a54'],
  ['#0b1529', '#182848', '#35486e', '#1a4258', '#09283c'],
];

function mixColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return 'rgb(' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',') + ')';
}

export function skyPaletteAt(clock) {
  const bounds = [0, 6400, 12800, 19200, 24000];
  const p = clock.phaseIdx;
  const t = Math.min(1, Math.max(0, (clock.activeTicks - bounds[p]) / (bounds[p + 1] - bounds[p])));
  const cur = SKIES[p];
  const nxt = SKIES[Math.min(3, p + 1)];
  return cur.map((c, i) => mixColor(c, nxt[i], t * 0.85));
}

export function drawMangroveLagoon(ctx, clock, timeSec) {
  const sky = skyPaletteAt(clock);
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 30);
  grad.addColorStop(0, sky[0]);
  grad.addColorStop(0.55, sky[1]);
  grad.addColorStop(1, sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.horizon + 2);

  const dayT = Math.min(1, clock.activeTicks / 24000);
  if (dayT < 0.8) {
    const sunX = 860 - dayT * 140;
    const sunY = 60 + dayT * 240;
    ctx.fillStyle = '#fff3b0';
    ctx.globalAlpha = 0.3;
    ctx.beginPath(); ctx.arc(sunX, sunY, 54, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(sunX, sunY, 29, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#eef2ff';
    ctx.beginPath(); ctx.arc(1064, 66, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = sky[0];
    ctx.beginPath(); ctx.arc(1075, 59, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 30; i++) {
      const sx = (i * 173) % 1240 + 20;
      const sy = (i * 61) % 150 + 14;
      ctx.globalAlpha = 0.3 + 0.45 * Math.abs(Math.sin(timeSec * 0.7 + i * 1.3));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 360 + timeSec * 4) % 1420) - 70;
    const cy = 44 + i * 30;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 92, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52, cy + 6, 58, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTreeLine(ctx, clock);
  return sky;
}

function drawMangrove(ctx, x, baseY, scale, dark) {
  ctx.fillStyle = dark;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 5 * scale;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 6 * scale, baseY - 42 * scale);
    ctx.quadraticCurveTo(x + i * 15 * scale, baseY - 16 * scale, x + i * 23 * scale, baseY + 8 * scale);
    ctx.stroke();
  }
  ctx.lineWidth = 9 * scale;
  ctx.beginPath();
  ctx.moveTo(x, baseY - 38 * scale);
  ctx.quadraticCurveTo(x + 7 * scale, baseY - 84 * scale, x + 2 * scale, baseY - 122 * scale);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, baseY - 142 * scale, 72 * scale, 32 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 42 * scale, baseY - 124 * scale, 44 * scale, 22 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 46 * scale, baseY - 126 * scale, 48 * scale, 24 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTreeLine(ctx, clock) {
  const dark = clock.phaseIdx >= 3 ? '#081222' : '#1a3044';
  ctx.fillStyle = dark;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.moveTo(330, VIEW.horizon);
  for (let x = 330; x <= 1010; x += 42) {
    ctx.lineTo(x + 21, VIEW.horizon - 10 - ((x * 7) % 15));
    ctx.lineTo(x + 42, VIEW.horizon);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  drawMangrove(ctx, 66, VIEW.horizon + 6, 0.95, dark);
  drawMangrove(ctx, 1222, VIEW.horizon + 8, 1.05, dark);
  drawMangrove(ctx, 1128, VIEW.horizon + 3, 0.6, dark);
}

export function drawLantern(ctx, x, y, lit, timeSec) {
  if (lit) {
    const flicker = 0.9 + Math.sin(timeSec * 7 + x) * 0.08;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 52 * flicker);
    glow.addColorStop(0, 'rgba(255,208,112,0.6)');
    glow.addColorStop(1, 'rgba(255,208,112,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, 52 * flicker, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = lit ? '#ffd27a' : '#8a7a5a';
  ctx.beginPath();
  ctx.ellipse(x, y, 10, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(x - 6, y - 16, 12, 4);
  ctx.fillRect(x - 6, y + 12, 12, 4);
}

export function drawPier(ctx, clock, timeSec) {
  const lit = clock.phaseIdx >= 2;
  // posts into the water
  ctx.fillStyle = '#2e2115';
  for (const px of [36, 128, 220, 312]) ctx.fillRect(px, PIER.deckY + 12, 13, 120);
  // deck planks
  ctx.fillStyle = '#5a4230';
  ctx.fillRect(0, PIER.deckY, PIER.deckRight, 15);
  ctx.fillStyle = '#6d5138';
  for (let x = 6; x < PIER.deckRight - 30; x += 36) ctx.fillRect(x, PIER.deckY + 2, 29, 3);
  ctx.fillStyle = '#463322';
  ctx.fillRect(0, PIER.deckY + 12, PIER.deckRight, 4);
  // lantern post at the deck's end
  ctx.fillStyle = '#33261a';
  ctx.fillRect(PIER.lanternX - 3, PIER.lanternY + 14, 7, PIER.deckY - PIER.lanternY - 14);
  drawLantern(ctx, PIER.lanternX, PIER.lanternY, lit, timeSec);
  // creel basket beside the angler
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.moveTo(96, PIER.deckY - 30);
  ctx.lineTo(142, PIER.deckY - 30);
  ctx.lineTo(134, PIER.deckY);
  ctx.lineTo(104, PIER.deckY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5f472a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(100, PIER.deckY - 20);
  ctx.lineTo(138, PIER.deckY - 20);
  ctx.stroke();
  // far-bank lantern on the right
  ctx.fillStyle = '#0e1c2c';
  ctx.fillRect(1176, VIEW.horizon + 40, 7, 66);
  drawLantern(ctx, 1180, VIEW.horizon + 28, lit, timeSec);
}

export function drawFireflies(ctx, clock, timeSec) {
  if (clock.phaseIdx < 3) return;
  for (let i = 0; i < 16; i++) {
    const x = 90 + ((i * 211 + Math.sin(timeSec * 0.5 + i * 2.1) * 42) % 1100);
    const y = 260 + ((i * 83) % 150) + Math.cos(timeSec * 0.7 + i) * 11;
    const glow = 0.3 + 0.7 * Math.abs(Math.sin(timeSec * 1.3 + i * 1.7));
    ctx.fillStyle = 'rgba(255,240,160,' + (glow * 0.9).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}
