// The water itself: indigo gradient, sun glitter, lantern reflections
// that fracture around a breaching fish, and the three cast zones.

import { VIEW, PIER } from './lagoon.js';
import { waterXForDistance } from '../fishing/casting.js';

export function drawWaterReflections(ctx, sky, clock, timeSec, fracture) {
  const grad = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  grad.addColorStop(0, sky[3]);
  grad.addColorStop(1, sky[4]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);

  // sun glitter path
  if (clock.phaseIdx < 3) {
    ctx.fillStyle = 'rgba(255,220,150,0.15)';
    for (let i = 0; i < 20; i++) {
      const y = VIEW.horizon + 14 + i * 24;
      const w = 26 + i * 8;
      const wob = Math.sin(timeSec * 1.4 + i * 1.7) * 13;
      ctx.fillRect(790 - w / 2 + wob, y, w, 3);
    }
  }

  // wave lines
  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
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

  drawLanternReflection(ctx, PIER.lanternX, clock, timeSec, fracture);
  drawLanternReflection(ctx, 1180, clock, timeSec, null);
}

// A column of amber dashes under a lantern. Near a breaching fish the
// dashes scatter — the reflection fractures where the fish breaks it.
function drawLanternReflection(ctx, x, clock, timeSec, fracture) {
  if (clock.phaseIdx < 2) return;
  ctx.fillStyle = 'rgba(255,196,96,0.22)';
  for (let i = 0; i < 14; i++) {
    const y = VIEW.horizon + 44 + i * 30;
    let w = 6 + i * 2.1;
    let offset = Math.sin(timeSec * 2.1 + i * 1.9) * 4;
    if (fracture) {
      const dy = Math.abs(y - fracture.y);
      if (dy < 90) {
        const scatter = (1 - dy / 90) * fracture.strength;
        offset += Math.sin(i * 12.9898) * 46 * scatter;
        w *= 1 - scatter * 0.4;
      }
    }
    ctx.fillRect(x - w / 2 + offset, y, w, 3.4);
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

// Mangrove root knees breaking the surface at the Roots spot: short
// dark verticals with a waterline break, denser and taller at low tide.
export function drawExposedRoots(ctx, clock, tideLabel) {
  const low = tideLabel === 'LOW';
  const clusters = low ? [448, 540, 632] : [500, 610];
  for (const cx of clusters) {
    const baseY = 486 + (cx % 40);
    for (let i = -1; i <= 1; i++) {
      const x = cx + i * 20;
      const h = (low ? 36 : 22) - Math.abs(i) * 7;
      ctx.strokeStyle = 'rgba(13,26,38,0.92)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, baseY + 16);
      ctx.quadraticCurveTo(x + i * 4, baseY - h * 0.4, x + i * 7, baseY - h);
      ctx.stroke();
    }
    // a root arc joining the knees under the surface
    ctx.strokeStyle = 'rgba(13,26,38,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 30, baseY + 12);
    ctx.quadraticCurveTo(cx, baseY - 6, cx + 30, baseY + 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 14, 44, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}
