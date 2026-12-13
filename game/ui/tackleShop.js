// The tackle shop at Lantern Pier: sell the creel, compare gear with
// two casting arcs over the lagoon, and buy what the day earned.

import { ROD_AND_LURE_STATS, rodById, REPAIR_PRICE } from '../fishing/gear.js';
import { creelTotals } from '../fishing/catches.js';
import { kgLabel } from '../fishing/species.js';
import { calculateCastLanding, waterXForDistance, surfaceYForDistance } from '../fishing/casting.js';
import { panel, text } from './fishingHud.js';
import { VIEW } from '../art/lagoon.js';
import { rodTipFor } from '../art/angler.js';

export const SHOP_PANEL = { x: 756, y: 60, w: 504, h: 680 };

export function shopRows() {
  const rows = [];
  let y = 262;
  for (const rod of ROD_AND_LURE_STATS.rods) {
    rows.push({ kind: 'rod', id: rod.id, y, h: 54 });
    y += 60;
  }
  y += 10;
  for (const lure of ROD_AND_LURE_STATS.lures) {
    rows.push({ kind: 'lure', id: lure.id, y, h: 46 });
    y += 54;
  }
  return rows;
}

export function shopHitTest(mx, my) {
  const { x, w } = SHOP_PANEL;
  if (mx < x + 24 || mx > x + w - 24) return null;
  if (my >= 168 && my <= 224) return { kind: 'sell' };
  for (const row of shopRows()) {
    if (my >= row.y && my <= row.y + row.h) return { kind: row.kind, id: row.id };
  }
  if (my >= 656 && my <= 712) return { kind: 'repair' };
  return null;
}

// Rod colours in the comparison: bamboo pale blue, carbon gold —
// the same two colours carry the arcs, the markers and the numbers.
const ROD_COLORS = { bamboo: '#B4CDDF', carbon: '#FFD575', nightrod: '#C9A7EB' };

function drawCastingArcs(ctx, game) {
  const tip = rodTipFor(0.1);
  const current = rodById(game.wallet.rodId);
  const selected = rodById(game.shopSelectedRod || game.wallet.rodId);
  // Schematic full-charge arcs across the visible water: the landing
  // marker's reach grows with the rod's range, labelled with the numbers.
  const arcs = [
    { rod: current, color: ROD_COLORS[current.id] },
    { rod: selected, color: ROD_COLORS[selected.id] },
  ];
  for (const arc of arcs) {
    const landing = calculateCastLanding(1200, arc.rod.id, 0);
    const lx = 380 + (landing.distance / 3.0) * 300;
    const ly = surfaceYForDistance(landing.distance) + 30;
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = 5;
    ctx.setLineDash([9, 6]);
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + lx) / 2, Math.min(tip.y, ly) - 140, lx, ly);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = arc.color;
    ctx.beginPath();
    ctx.ellipse(lx, ly + 4, 23, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, arc.rod.range.toFixed(2) + ' ' + landing.zoneId.toUpperCase(), lx, ly - 22, 24, arc.color, 'center', 700);
  }
  drawCastRangePanel(ctx, current, selected);
}

// The comparison in one glance: how far each rod throws at full
// charge, and how fast it sets the hook. Numbers first, big enough
// to survive the thumbnail.
function drawCastRangePanel(ctx, current, selected) {
  const x = 35;
  const y = 575;
  const w = 680;
  const h = 175;
  ctx.fillStyle = 'rgba(8,23,37,0.94)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.32)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  text(ctx, 'CAST RANGE', x + 28, y + 44, 30, '#ffd98a');
  text(
    ctx,
    current.name.replace(' ROD', '') + ' → ' + selected.name.replace(' ROD', ''),
    x + w - 28, y + 44, 22, '#aee3ff', 'right', 600,
  );

  const fromZone = calculateCastLanding(1200, current.id, 0).zoneId.toUpperCase();
  const toZone = calculateCastLanding(1200, selected.id, 0).zoneId.toUpperCase();
  const fromText = current.range.toFixed(2) + ' ' + fromZone;
  const toText = selected.range.toFixed(2) + ' ' + toZone;
  ctx.font = '700 48px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const fromW = ctx.measureText(fromText).width;
  const arrowW = ctx.measureText(' → ').width;
  const toW = ctx.measureText(toText).width;
  let cursor = x + (w - (fromW + arrowW + toW)) / 2;
  ctx.fillStyle = ROD_COLORS[current.id];
  ctx.fillText(fromText, cursor, y + 104);
  cursor += fromW;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(' → ', cursor, y + 104);
  cursor += arrowW;
  ctx.fillStyle = ROD_COLORS[selected.id];
  ctx.fillText(toText, cursor, y + 104);

  text(
    ctx,
    'HOOK ' + current.hookWindowMs + ' → ' + selected.hookWindowMs + ' ms',
    x + w / 2, y + 150, 32, '#dcebf7', 'center', 600,
  );
}

function gearRow(ctx, x, y, w, h, title, sub, state) {
  const colors = {
    equipped: 'rgba(255,184,77,0.95)',
    owned: 'rgba(46,90,130,0.9)',
    buyable: 'rgba(46,90,130,0.9)',
    poor: 'rgba(40,52,66,0.75)',
    selected: 'rgba(90,70,30,0.95)',
  };
  ctx.fillStyle = colors[state] || colors.owned;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  if (state === 'selected') {
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  const dark = state === 'equipped';
  text(ctx, title, x + 16, y + 21, 21, dark ? '#2a1a05' : '#ffffff');
  text(ctx, sub, x + 16, y + h - 6, 20, dark ? '#4a3208' : 'rgba(220,235,247,0.88)', 'left', 500);
}

export function drawGearComparison(ctx, game) {
  // lagoon stays visible on the left; arcs drawn over the water
  drawCastingArcs(ctx, game);

  const { x, y, w, h } = SHOP_PANEL;
  panel(ctx, x, y, w, h, 0.97);
  text(ctx, 'TACKLE SHOP', x + 24, y + 52, 32, '#ffd98a');
  text(ctx, 'WALLET ' + game.wallet.coins, x + w - 24, y + 52, 30, '#ffd98a', 'right');

  const creel = creelTotals(game.book);
  // sale proceeds + wallet, the day's worth in big numbers
  ctx.fillStyle = creel.count > 0 ? 'rgba(255,184,77,0.95)' : 'rgba(40,52,66,0.75)';
  ctx.beginPath();
  ctx.roundRect(x + 24, 168, w - 48, 56, 10);
  ctx.fill();
  text(
    ctx,
    creel.count > 0
      ? 'SELL CREEL: ' + creel.count + ' FISH · ' + kgLabel(creel.kgH) + ' KG · ' + creel.value + ' COINS'
      : game.lastSale
        ? 'SOLD: ' + game.lastSale.count + ' FISH · ' + kgLabel(game.lastSale.kgH) + ' KG · ' + game.lastSale.value + ' COINS'
        : 'CREEL EMPTY',
    x + w / 2, 204, 23, creel.count > 0 ? '#2a1a05' : '#ffd98a', 'center',
  );
  void y;

  const current = rodById(game.wallet.rodId);
  const selected = rodById(game.shopSelectedRod || game.wallet.rodId);
  text(ctx, 'RODS — click to compare / buy', x + 24, 252, 22, '#aee3ff', 'left', 600);

  for (const row of shopRows()) {
    if (row.kind === 'rod') {
      const rod = rodById(row.id);
      const owned = game.wallet.ownedRods.includes(rod.id);
      const equipped = game.wallet.rodId === rod.id;
      const isSelected = selected.id === rod.id && !equipped;
      const state = equipped ? 'equipped' : isSelected ? 'selected' : owned ? 'owned' : game.wallet.coins >= rod.price ? 'buyable' : 'poor';
      const title = rod.name + (equipped ? ' — EQUIPPED' : owned ? ' — owned' : ' — ' + rod.price + ' coins');
      const reachShort = rod.id === 'carbon' ? 'NEAR/MID/FAR' : rod.id === 'nightrod' ? 'NEAR/MID/FAR*' : 'NEAR/MID';
      const sub = 'range ' + rod.range.toFixed(2) + ' · ' + reachShort + ' · hook ' + rod.hookWindowMs + 'ms';
      gearRow(ctx, x + 24, row.y, w - 48, row.h, title, sub, state);
    } else {
      const lure = ROD_AND_LURE_STATS.lures.find((l) => l.id === row.id);
      const owned = game.wallet.ownedLures.includes(lure.id);
      const equipped = game.wallet.lureId === lure.id;
      const state = equipped ? 'equipped' : owned ? 'owned' : game.wallet.coins >= lure.price ? 'buyable' : 'poor';
      const title = lure.name + (equipped ? ' — EQUIPPED' : owned ? ' — owned' : ' — ' + lure.price + ' coins');
      gearRow(ctx, x + 24, row.y, w - 48, row.h, title, lure.blurb, state);
    }
  }

  // comparison line for the selected rod
  if (selected.id !== current.id) {
    panel(ctx, x + 24, 612, w - 48, 38, 0.9);
    text(
      ctx,
      'range ' + current.range.toFixed(2) + ' → ' + selected.range.toFixed(2) + ' · hook ' + current.hookWindowMs + '→' + selected.hookWindowMs + 'ms · ' + selected.price + ' coins',
      x + w / 2, 638, 19, '#ffe9b8', 'center', 600,
    );
  }

  // line repair / re-splice
  const repairState = !game.wallet.lineBroken ? 'owned' : game.wallet.coins >= REPAIR_PRICE ? 'buyable' : 'poor';
  gearRow(
    ctx, x + 24, 656, w - 48, 56,
    game.wallet.lineBroken ? 'REPAIR LINE — ' + REPAIR_PRICE + ' coins' : 'LINE SOUND',
    game.wallet.lineBroken ? 'or re-splice free from the pier (6s)' : 'fresh line, ready to cast',
    repairState,
  );

  text(ctx, 'press B to close', x + w / 2, 736, 22, 'rgba(230,240,250,0.7)', 'center', 500);
  void VIEW;
}
