// The water itself: indigo gradient, sun glitter, lantern reflections
// that fracture around a breaching fish, and the three cast zones.

import { VIEW, PIER } from './lagoon.js';
import { waterXForDistance } from '../fishing/casting.js';

// Deterministic cosmetic hash for reflection jitter: visual noise
// only, never the gameplay stream.
function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawWaterReflections(ctx, sky, clock, timeSec, fracture) {
  // The lagoon's own palette: lit at the horizon, deep in the
  // foreground, so the warm reflections carry the frame.
  const grad = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  grad.addColorStop(0, '#315D70');
  grad.addColorStop((430 - VIEW.horizon) / (VIEW.h - VIEW.horizon), '#16465C');
  grad.addColorStop(1, '#09283B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);
  void sky;

  drawLightColumn(ctx, clock, timeSec);

  // wave lines, kept quiet so the water behind the line stays calm
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 10; row++) {
    const y = VIEW.horizon + 30 + row * 52;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 34) {
      const yy = y + Math.sin(x * 0.02 + timeSec * 1.1 + row * 1.3) * 2.4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  drawLanternReflection(ctx, PIER.lanternX, clock, timeSec, fracture, 18, 27, 34);
  drawLanternReflection(ctx, 1180, clock, timeSec, null, 12, 30, 16);
  if (fracture && fracture.x) drawFishReflection(ctx, fracture);
}

// The low sun's (later the moon's) broken glitter column: short warm
// highlights, wider and dimmer with depth, never a solid path.
function drawLightColumn(ctx, clock, timeSec) {
  const dayT = Math.min(1, clock.activeTicks / 24000);
  const lightX = clock.phaseIdx < 3 ? 860 - dayT * 140 : 1064;
  for (let i = 0; i < 21; i++) {
    const y = VIEW.horizon + 17 + i * 21;
    const depth = i / 20;
    const w = Math.min(95, 12 + depth * 70 + hash01(i * 3 + 1) * 13);
    const offset = (hash01(i * 5 + 2) - 0.5) * 36 + Math.sin(timeSec * 1.3 + i * 1.9) * 6;
    const alpha = (0.08 + hash01(i * 7 + 3) * 0.27) * (1 - depth * 0.45);
    ctx.fillStyle = i % 2 === 0
      ? 'rgba(255,211,131,' + alpha.toFixed(3) + ')'
      : 'rgba(255,232,175,' + alpha.toFixed(3) + ')';
    ctx.fillRect(lightX - w / 2 + offset, y, w, 3);
    // a second shorter dash breaks most rows into two glints
    if (hash01(i * 11 + 4) > 0.45) {
      ctx.fillRect(lightX + w * 0.18 + offset * 0.6, y + 5, w * 0.38, 2.4);
    }
  }
}

// A column of amber dashes under a lantern, reaching down the water.
// Near a breaching fish the dashes scatter — the reflection fractures
// where the fish breaks it.
function drawLanternReflection(ctx, x, clock, timeSec, fracture, count, step, maxW) {
  if (clock.phaseIdx < 2) return;
  for (let i = 0; i < count; i++) {
    const y = VIEW.horizon + 47 + i * step;
    let w = 6 + (i / Math.max(1, count - 1)) * (maxW - 6);
    let offset = Math.sin(timeSec * 2.1 + i * 1.9) * 4 + (hash01(i * 13 + x) - 0.5) * 6;
    if (fracture) {
      const dy = Math.abs(y - fracture.y);
      if (dy < 90) {
        const scatter = (1 - dy / 90) * fracture.strength;
        offset += Math.sin(i * 12.9898) * 46 * scatter;
        w *= 1 - scatter * 0.4;
      }
    }
    const alpha = 0.3 - (i / count) * 0.18;
    ctx.fillStyle = 'rgba(255,211,131,' + alpha.toFixed(3) + ')';
    ctx.fillRect(x - w / 2 + offset, y, w, 3.4);
  }
}

// The breaching fish mirrored below the splash: dark, distorted and
// broken into streaks that shorten as they sink.
function drawFishReflection(ctx, fracture) {
  const len = fracture.len || 220;
  for (let i = 0; i < 6; i++) {
    const y = fracture.y + 22 + i * 12;
    const w = len * (0.72 - i * 0.09);
    const offset = (hash01(i * 7 + 3) - 0.5) * 34;
    const alpha = 0.34 * fracture.strength * (1 - i * 0.13);
    ctx.fillStyle = 'rgba(3,10,18,' + alpha.toFixed(3) + ')';
    ctx.fillRect(fracture.x - w / 2 + offset, y, w * 0.58, 4);
    ctx.fillRect(fracture.x + w * 0.14 + offset * 0.7, y + 2, w * 0.3, 3);
  }
}

// Faint zone boundaries with labels, brightened for the active zone.
export function drawCastZones(ctx, activeZone, charging) {
  const bounds = [
    { id: 'near', label: 'NEAR', from: 0.25, to: 1.0 },
    { id: 'mid', label: 'MID', from: 1.0, to: 2.0 },
    { id: 'far', label: 'FAR', from: 2.0, to: 3.0 },
  ];
  for (const zone of bounds) {
    const x0 = waterXForDistance(zone.from);
    const x1 = waterXForDistance(Math.min(3.0, zone.to));
    const active = activeZone === zone.id;
    ctx.fillStyle = active ? 'rgba(255,230,160,0.07)' : 'rgba(255,255,255,0.02)';
    ctx.fillRect(x0, VIEW.horizon + 60, x1 - x0, VIEW.h - VIEW.horizon - 60);
    ctx.strokeStyle = active ? 'rgba(255,230,160,0.55)' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = active ? 2.4 : 1.4;
    ctx.setLineDash([9, 8]);
    ctx.beginPath();
    ctx.moveTo(x1, VIEW.horizon + 70);
    ctx.lineTo(x1, VIEW.h - 46);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = active ? '#ffe696' : 'rgba(235,245,255,0.55)';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(zone.label, (x0 + x1) / 2, VIEW.h - 56);
  }
  if (charging) {
    ctx.fillStyle = 'rgba(255,240,200,0.75)';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('release to throw', 760, VIEW.horizon + 96);
  }
}

// The projected landing marker while charging; red where roots snag.
export function drawLandingMarker(ctx, x, y, snags, timeSec) {
  const pulse = 1 + Math.sin(timeSec * 6) * 0.12;
  ctx.strokeStyle = snags ? '#ff6a4d' : '#ffe696';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 22 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 14);
  ctx.lineTo(x + 12, y + 10);
  ctx.moveTo(x + 12, y - 14);
  ctx.lineTo(x - 12, y + 10);
  ctx.stroke();
  if (snags) {
    ctx.fillStyle = '#ff8a70';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ROOTS — SNAG', x, y - 26);
  }
}

export function drawRipples(ctx, ripples) {
  for (const r of ripples) {
    const t = r.ageTicks / r.lifeTicks;
    if (t >= 1) continue;
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * (1 - t)).toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 6 + t * r.size, (6 + t * r.size) * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Mangrove roots at the Roots spot: one branching system spanning
// x 400–660 — knees of uneven height joined by diagonal roots that
// arc between neighbours, taller and denser at low tide. Drawn low
// on the water so the line's airspace stays calm.
export function drawExposedRoots(ctx, clock, tideLabel) {
  const low = tideLabel === 'LOW';
  const knees = low
    ? [{ x: 414, h: 30, lean: -6 }, { x: 478, h: 44, lean: 5 }, { x: 548, h: 37, lean: -4 }, { x: 618, h: 28, lean: 7 }]
    : [{ x: 470, h: 22, lean: 4 }, { x: 580, h: 18, lean: -5 }];
  const baseY = 498;
  ctx.lineCap = 'round';

  // connecting roots first: diagonals arcing knee to knee, some
  // breaking the surface, some running just under it
  ctx.strokeStyle = 'rgba(13,26,38,0.6)';
  ctx.lineWidth = 5;
  for (let i = 0; i < knees.length - 1; i++) {
    const a = knees[i];
    const b = knees[i + 1];
    ctx.beginPath();
    ctx.moveTo(a.x, baseY + 12);
    ctx.quadraticCurveTo((a.x + b.x) / 2, baseY - 10 - (i % 2) * 6, b.x, baseY + 12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(a.x + a.lean, baseY - a.h * 0.45);
    ctx.quadraticCurveTo((a.x + b.x) / 2 + 8, baseY - 4, b.x + b.lean * 0.4, baseY - b.h * 0.3);
    ctx.stroke();
  }

  for (const knee of knees) {
    // main knee, leaning its own way
    ctx.strokeStyle = 'rgba(13,26,38,0.92)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(knee.x, baseY + 18);
    ctx.quadraticCurveTo(knee.x + knee.lean * 0.4, baseY - knee.h * 0.4, knee.x + knee.lean, baseY - knee.h);
    ctx.stroke();
    // two side shoots branching off the knee at uneven angles
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(knee.x + knee.lean * 0.3, baseY - knee.h * 0.3);
    ctx.quadraticCurveTo(knee.x - 14, baseY - knee.h * 0.5, knee.x - 24, baseY - knee.h * 0.72);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(knee.x + knee.lean * 0.5, baseY - knee.h * 0.55);
    ctx.quadraticCurveTo(knee.x + 12, baseY - knee.h * 0.7, knee.x + 20, baseY - knee.h * 0.6);
    ctx.stroke();
    // waterline break around the knee
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(knee.x, baseY + 15, 30, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  void clock;
}
