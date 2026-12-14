// The fishing interface: two quiet clusters at the top, the fight
// cluster low in the centre, and the landing presentation. Type stays
// large enough to read when the cover shrinks to contact-sheet size.

import { PHASES, clockLabel, tideAt, windAt, windLabel } from '../fishing/dayClock.js';
import { SPOTS } from '../fishing/habitat.js';
import { creelTotals, dayTotals } from '../fishing/catches.js';
import { kgLabel } from '../fishing/species.js';
import { fightCommand, staminaPercent } from '../fishing/fight.js';
import { rodById } from '../fishing/gear.js';
import { drawFishBySpecies } from '../art/fish.js';
import { VIEW } from '../art/lagoon.js';

export function panel(ctx, x, y, w, h, alpha = 0.8) {
  ctx.fillStyle = 'rgba(9,20,34,' + alpha + ')';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.32)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.fillText(str, x, y);
}

export const SPOT_CHIPS = [
  { id: 'roots', label: '1 ROOTS', x: 26, y: 118, w: 118, h: 34 },
  { id: 'channel', label: '2 CHANNEL', x: 152, y: 118, w: 146, h: 34 },
  { id: 'pier', label: '3 PIER', x: 306, y: 118, w: 104, h: 34 },
];

export function drawFishingHud(ctx, game) {
  const { clock, book } = game;
  const phase = PHASES[clock.phaseIdx];
  const tide = tideAt(clock.activeTicks);
  const spot = SPOTS.find((s) => s.id === game.spotId);

  // Top-left cluster: clock, phase, spot, tide. Wind and the spot
  // chips are cast-decision tools — mid-fight they step aside so the
  // fish, the line and the tension meter own the frame. In their
  // place the fight shows why this fish came from this water: the
  // splashdown conditions that shaped its size and timing.
  const fighting = game.state === 'fight';
  panel(ctx, 14, 12, 500, 144);
  text(ctx, clockLabel(clock.activeTicks) + ' · ' + phase.name, 28, 56, 38, '#ffffff');
  const tideShown = fighting && game.fight.splashTideLabel ? game.fight.splashTideLabel : tide.label;
  text(ctx, spot.name + ' · ' + tideShown + ' TIDE', 28, 94, 29, '#ffd98a');
  if (fighting) drawSplashReason(ctx, game);
  if (!fighting) text(ctx, windLabel(windAt(clock.activeTicks)), 500, 56, 24, '#aee3ff', 'right', 600);
  for (const chip of fighting ? [] : SPOT_CHIPS) {
    const active = game.spotId === chip.id;
    ctx.fillStyle = active ? 'rgba(255,184,77,0.95)' : 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(chip.x, chip.y, chip.w, chip.h, 9);
    ctx.fill();
    text(ctx, chip.label, chip.x + chip.w / 2, chip.y + 24, 22, active ? '#2a1a05' : '#dcebf7', 'center');
  }

  // top-right cluster: the counted catch and what the day is worth
  const creel = creelTotals(book);
  const day = dayTotals(book);
  panel(ctx, 856, 12, 410, 104);
  text(ctx, creel.count + ' FISH · ' + kgLabel(creel.kgH) + ' KG', 1248, 58, 42, '#ffffff', 'right');
  text(ctx, 'DAY VALUE ' + day.gross, 1248, 94, 27, '#ffd98a', 'right', 600);

  if (game.state === 'fight') drawFightCluster(ctx, game);
  if (game.state === 'charging') drawChargeCluster(ctx, game);
  if (game.state === 'bite' || game.state === 'waiting') drawBitePrompt(ctx, game);
  drawMessage(ctx, game);
  drawHint(ctx, game);
}

// The third HUD line during a fight: the splashdown rule that shaped
// this fish. A raised weight floor (low-tide roots catfish) outranks
// the night notes, which outrank the plain weight range it rolled in.
function drawSplashReason(ctx, game) {
  const fight = game.fight;
  const species = fight.species;
  if (!species) return;
  const short = species.name.split(' ').pop().toUpperCase();
  const rod = rodById(fight.splashRodId || game.rodId);
  let label;
  let value;
  if (fight.weightMinH > species.kgMinH) {
    label = short + ' MIN ';
    value = kgLabel(species.kgMinH) + ' → ' + kgLabel(fight.weightMinH) + ' KG';
  } else if (species.id === 'koi' && fight.splashSpotId === 'pier' && fight.splashPhaseIdx === 3) {
    label = short + ' · ';
    value = 'NIGHT-ONLY SPECIES';
  } else if (fight.splashPhaseIdx === 3 && rod.nightBiteCutMs > 0) {
    label = 'NIGHT BITE ';
    value = '−' + (rod.nightBiteCutMs / 1000).toFixed(2) + ' s';
  } else {
    label = short + ' ';
    value = kgLabel(fight.weightMinH) + '–' + kgLabel(fight.weightMaxH) + ' KG · ' + (fight.splashZoneId || '').toUpperCase();
  }
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#B7D9E8';
  ctx.fillText(label, 28, 140);
  ctx.fillStyle = '#FFD575';
  ctx.fillText(value, 28 + ctx.measureText(label).width, 140);
}

function drawFightCluster(ctx, game) {
  const fight = game.fight;
  const x = 390;
  const y = 618;
  const w = 500;
  // Deep panel, taller than the meter needs: the bottom row is the
  // hook evidence — the false dips read and the press that beat them.
  ctx.fillStyle = 'rgba(8,23,37,0.94)';
  ctx.beginPath();
  ctx.roundRect(373, 574, 534, 204, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.32)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const tensionNow = Math.round(fight.tension / 100);
  text(ctx, 'TENSION ' + tensionNow, x, y, 38, '#ffffff');
  const command = fightCommand(fight);
  text(ctx, command, x + w, y, 34, command === 'LET IT RUN' ? '#ff8a70' : '#8fe388', 'right');

  // Tension meter: the five zones stay painted at full strength —
  // slip, slack, sweet, strain, snap — and a white needle with a
  // dark outline rides them, so the safe band reads at a glance.
  const barY = y + 14;
  const zones = [
    [0, 8, '#527BA4'], [8, 35, '#284459'], [35, 70, '#46CB87'],
    [70, 92, '#D59A46'], [92, 100, '#ED625A'],
  ];
  for (const [from, to, color] of zones) {
    ctx.fillStyle = color;
    ctx.fillRect(x + (from / 100) * w, barY, ((to - from) / 100) * w, 20);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, barY, w, 20);
  const needleX = x + (fight.tension / 10000) * w;
  ctx.fillStyle = '#0A1622';
  ctx.fillRect(needleX - 3.5, barY - 4, 7, 28);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(needleX - 2.5, barY - 3, 5, 26);

  const staminaPct = Math.round(staminaPercent(fight));
  const shortName = fight.species.name.split(' ').pop().toUpperCase();
  text(ctx, shortName + ' STAMINA ' + staminaPct + '%', x, barY + 48, 22, '#aee3ff', 'left', 600);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, barY + 56, w, 13);
  ctx.fillStyle = '#6fc3ff';
  ctx.fillRect(x, barY + 56, (fight.stamina / fight.staminaMax) * w, 13);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.strokeRect(x, barY + 56, w, 13);
  const dirLabel = fight.cyclePhase === 'windup'
    ? 'IT WINDS UP…'
    : fight.direction === 'deep' ? 'DIVING DEEP' : fight.direction === 'left' ? 'RUNNING LEFT' : 'RUNNING RIGHT';
  text(ctx, dirLabel, x + w, barY + 48, 22, '#ffd98a', 'right', 600);

  // Hook evidence: how many false dips were read, and how fast the
  // press landed inside the rod's window. Real numbers from the bite.
  ctx.fillStyle = '#45687A';
  ctx.fillRect(390, 719, 500, 1);
  const dipLabel = fight.hookFeint
    ? (fight.hookNibbles === 1 ? 'FEINT' : 'FEINTS')
    : (fight.hookNibbles === 1 ? 'NIBBLE' : 'NIBBLES');
  const evidenceLeft = fight.hookNibbles + ' ' + dipLabel + ' · ';
  const evidenceRight = 'HOOK ' + fight.hookResponseMs + ' / ' + fight.hookWindowMs + ' ms';
  ctx.font = '700 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const evidenceX = 640 - (ctx.measureText(evidenceLeft).width + ctx.measureText(evidenceRight).width) / 2;
  ctx.fillStyle = '#F0F6FA';
  ctx.fillText(evidenceLeft, evidenceX, 758);
  ctx.fillStyle = '#FFD575';
  ctx.fillText(evidenceRight, evidenceX + ctx.measureText(evidenceLeft).width, 758);
}

function drawChargeCluster(ctx, game) {
  const x = 440;
  const y = 640;
  const w = 400;
  panel(ctx, x - 16, y - 40, w + 32, 104, 0.88);
  const projected = game.projected;
  text(ctx, 'CAST · ' + projected.zoneId.toUpperCase(), x, y, 30, '#ffffff');
  text(ctx, projected.distance.toFixed(2), x + w, y, 30, '#ffd98a', 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x, y + 12, w, 18);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57d977');
  grad.addColorStop(0.7, '#ffc44d');
  grad.addColorStop(1, '#ff7a5c');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y + 12, projected.power * w, 18);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.strokeRect(x, y + 12, w, 18);
  text(ctx, 'release to throw', x + w / 2, y + 54, 22, 'rgba(230,240,250,0.85)', 'center', 500);
}

function drawBitePrompt(ctx, game) {
  if (game.state === 'bite') {
    const pulse = 1 + Math.sin(game.tick * 0.9) * 0.04;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(200,40,20,0.94)';
    ctx.beginPath();
    ctx.roundRect(-150, -36, 300, 72, 16);
    ctx.fill();
    text(ctx, 'BITE! HOOK!', 0, 12, 36, '#ffffff', 'center');
    ctx.restore();
  } else if (game.floatKind === 'nibble' || game.floatKind === 'feint') {
    text(ctx, game.floatKind === 'feint' ? 'a feint… wait for the plunge' : 'nibble… wait for the plunge', 640, 292, 24, 'rgba(255,240,200,0.95)', 'center', 600);
  }
}

function drawMessage(ctx, game) {
  if (game.messageTicks <= 0 || !game.message) return;
  ctx.globalAlpha = Math.min(1, game.messageTicks / 30);
  panel(ctx, 290, 556, 700, 44, 0.88);
  text(ctx, game.message, 640, 586, 24, '#ffe9b8', 'center', 600);
  ctx.globalAlpha = 1;
}

function drawHint(ctx, game) {
  // No instructional footer during the fight: the tension cluster
  // already says hold, release, and which way the fish is running.
  if (game.state === 'fight') return;
  const hints = {
    ready: 'hold to charge a cast · 1/2/3 spot · B shop · L journal',
    charging: 'release to throw — the marker tells the truth',
    flying: 'watch the float…',
    waiting: 'a half dip lies — only the plunge is the bite',
    bite: 'press NOW to hook!',
    landing: 'landed!',
    spooked: 'spooked — wait for the full plunge next time',
    stolen: 'bait stolen — press inside the plunge',
    snagged: 'snagged in the roots',
    broken: 'line snapped — repair it or re-splice free',
    resplice: 're-splicing the line…',
    escaped: 'it escaped — keep the tension in the green',
  };
  const hint = hints[game.state] || '';
  if (hint) text(ctx, hint, 640, VIEW.h - 14, 22, 'rgba(235,245,255,0.75)', 'center', 500);
}

// The landing presentation: the caught fish, its weight and its price,
// with the creel counter already including it.
export function drawLandingPresentation(ctx, game) {
  const landing = game.landing;
  if (!landing) return;
  const record = landing.record;
  const t = Math.min(1, landing.ticks / 14);
  const settle = Math.sin(Math.min(1, landing.ticks / 30) * Math.PI) * 10;
  const day = dayTotals(game.book);

  ctx.fillStyle = 'rgba(6,14,24,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 240, 150, 800, 470, 0.94);
  text(ctx, 'LANDED!', 640, 208, 34, '#8fe388', 'center');

  const fishY = 320 - settle;
  drawFishBySpecies(ctx, record.speciesId, 640, fishY, 430, {
    wag: Math.sin(game.tick * 0.35) * 0.5,
    rimLight: true,
  });

  text(ctx, landing.speciesName.toUpperCase(), 640, 452, 40, '#ffffff', 'center');
  text(ctx, kgLabel(record.kgH) + ' KG · ' + record.cm + ' CM', 640, 518, 62, '#ffd98a', 'center');
  text(ctx, '+' + record.value + ' COINS', 640, 578, 56, '#8fe388', 'center');
  text(ctx, '★'.repeat(record.stars) + '☆'.repeat(5 - record.stars), 640, 612, 30, '#ffc44d', 'center');

  // The day so far, big enough to read at thumbnail size: every
  // landed fish visibly moves these three numbers.
  ctx.fillStyle = '#081725';
  ctx.beginPath();
  ctx.roundRect(225, 635, 830, 90, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.32)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(
    ctx,
    day.count + ' FISH · ' + kgLabel(day.kgH) + ' KG · DAY VALUE ' + day.gross,
    640, 694, 40, '#FFE4A0', 'center', 700,
  );
  void t;
}

export function drawBrokenLinePanel(ctx, game) {
  panel(ctx, 340, 280, 600, 240, 0.95);
  text(ctx, 'LINE SNAPPED!', 640, 340, 38, '#ff8a70', 'center');
  text(ctx, 'The fish took the hook with it.', 640, 378, 24, '#dcebf7', 'center', 500);
  text(ctx, 'Repair now — 8 coins (R)', 640, 430, 27, game.wallet.coins >= 8 ? '#8fe388' : 'rgba(200,215,230,0.5)', 'center', 600);
  text(ctx, 'Re-splice free — 6 seconds (F)', 640, 468, 27, '#ffd98a', 'center', 600);
  text(ctx, 'wallet ' + game.wallet.coins + ' coins', 640, 502, 22, 'rgba(230,240,250,0.75)', 'center', 500);
}

export function drawRespliceProgress(ctx, game) {
  panel(ctx, 440, 320, 400, 130, 0.92);
  text(ctx, 'RE-SPLICING…', 640, 368, 30, '#ffd98a', 'center');
  const t = 1 - game.stateTicks / 600;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(490, 386, 300, 16);
  ctx.fillStyle = '#57d977';
  ctx.fillRect(490, 386, 300 * t, 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.strokeRect(490, 386, 300, 16);
}
