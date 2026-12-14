// The angler on the pier and the bent rod. The rod bends continuously
// with line tension, and the luminous line runs from the rod tip to the
// fish's mouth — anchored mathematically, never decorative.

import { PIER } from './lagoon.js';

export const ROD_BASE = { x: 214, y: 398 };

export function rodTipFor(bend01) {
  return {
    x: ROD_BASE.x + 128 - bend01 * 44,
    y: ROD_BASE.y - 148 + bend01 * 66,
  };
}

export function drawAnglerAndBentRod(ctx, bend01, timeSec, casting) {
  const fx = PIER.anglerX;
  const fy = PIER.deckY;
  const tip = rodTipFor(bend01);
  const sway = Math.sin(timeSec * 0.9) * 1.5;

  // legs
  ctx.fillStyle = '#101c28';
  ctx.fillRect(fx - 13, fy - 86, 11, 86);
  ctx.fillRect(fx + 3, fy - 86, 11, 86);
  // boots
  ctx.fillRect(fx - 16, fy - 6, 17, 6);
  ctx.fillRect(fx + 2, fy - 6, 17, 6);
  // torso, leaning into the fight
  ctx.save();
  ctx.translate(fx, fy - 84);
  ctx.rotate(bend01 * 0.1 + sway * 0.002);
  ctx.fillStyle = '#16263662';
  ctx.fillStyle = '#162636';
  ctx.beginPath();
  ctx.roundRect(-15, -78, 30, 82, 9);
  ctx.fill();
  // warm lantern rim on the shoulder
  ctx.fillStyle = 'rgba(255,196,110,0.35)';
  ctx.beginPath();
  ctx.roundRect(6, -76, 8, 60, 4);
  ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#1c2c3c';
  ctx.beginPath(); ctx.arc(2, -92, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9a35c';
  ctx.beginPath(); ctx.ellipse(2, -102, 27, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(2, -107, 13, 7, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.restore();

  // arms to the rod grip
  ctx.strokeStyle = '#101c28';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx + 8, fy - 140);
  ctx.lineTo(ROD_BASE.x - 4, ROD_BASE.y + 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(fx + 10, fy - 128);
  ctx.lineTo(ROD_BASE.x + 16, ROD_BASE.y - 4);
  ctx.stroke();

  // the rod: a bending curve, thicker at the butt
  const ctrl = {
    x: ROD_BASE.x + 58 - bend01 * 22,
    y: ROD_BASE.y - 86 + bend01 * 14,
  };
  ctx.strokeStyle = '#241708';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x - 16, ROD_BASE.y + 18);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#8a5f30';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(ROD_BASE.x - 16, ROD_BASE.y + 18);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = '#3c4652';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 8, ROD_BASE.y + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9d4de';
  ctx.beginPath(); ctx.arc(ROD_BASE.x + 8, ROD_BASE.y + 12, 3.4, 0, Math.PI * 2); ctx.fill();

  return tip;
}

// Line sag follows tension: slack below 20, a slight curve near 50,
// nearly straight above 80. A dark under-stroke keeps the warm-white
// core readable over bright water and the fish's own flank.
export function drawLineToMouth(ctx, tip, mouth, tension01) {
  const sag = tension01 < 0.2
    ? 40 + (0.2 - tension01) * 150
    : tension01 > 0.8
      ? 5
      : 40 - (tension01 - 0.2) * 58;
  const midX = (tip.x + mouth.x) / 2;
  const midY = (tip.y + mouth.y) / 2 + Math.max(4, sag);
  ctx.strokeStyle = 'rgba(10,22,34,0.4)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, mouth.x, mouth.y);
  ctx.stroke();
  ctx.strokeStyle = tension01 > 0.85 ? '#ffe9b0' : '#fff6dc';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(midX, midY, mouth.x, mouth.y);
  ctx.stroke();
  // hook glint at the mouth
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(mouth.x, mouth.y, 3, 0, Math.PI * 2); ctx.fill();
}
