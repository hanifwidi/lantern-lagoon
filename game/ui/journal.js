// The field journal and the evening ledger: eight species with their
// records, and the day's worth graded S to C. Totals come from the
// committed catches, so the journal can never disagree with the creel.

import { FISH_SPECIES, kgLabel, speciesById } from '../fishing/species.js';
import { dayTotals, journalSpeciesFound } from '../fishing/catches.js';
import { summarizeEvening } from '../economy/ledger.js';
import { drawFishBySpecies } from '../art/fish.js';
import { panel, text } from './fishingHud.js';
import { VIEW } from '../art/lagoon.js';

function journalFrame(ctx, title) {
  ctx.fillStyle = 'rgba(5,11,19,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 110, 60, 1060, 680, 0.97);
  // brass spine with binder rings
  ctx.fillStyle = '#8a6a2f';
  ctx.fillRect(110, 60, 26, 680);
  ctx.fillStyle = '#c9a35c';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(123, 130 + i * 140, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, title, 162, 112, 30, '#ffd98a');
}

function speciesRow(ctx, game, species, x, y, w) {
  const record = game.book.journal[species.id];
  const found = record && record.count > 0;
  ctx.fillStyle = found ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.02)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 104, 10);
  ctx.fill();
  drawFishBySpecies(ctx, species.id, x + 96, y + 52, 140, { silhouette: !found });
  text(ctx, found ? species.name : '???', x + 188, y + 38, 25, found ? '#ffffff' : 'rgba(200,215,230,0.55)');
  text(ctx, '★'.repeat(species.stars) + '☆'.repeat(5 - species.stars), x + 188, y + 66, 22, '#ffc44d');
  if (found) {
    text(ctx, 'caught ' + record.count + ' · best ' + kgLabel(record.bestKgH) + ' kg', x + 188, y + 92, 22, '#aee3ff', 'left', 600);
  } else {
    text(ctx, species.hint, x + 188, y + 92, 22, 'rgba(200,215,230,0.6)', 'left', 500);
  }
}

export function drawSpeciesJournal(ctx, game) {
  journalFrame(ctx, 'FIELD JOURNAL — LAGOON SPECIES');
  text(ctx, journalSpeciesFound(game.book) + ' / 8 FOUND', 1140, 112, 26, '#aee3ff', 'right');
  FISH_SPECIES.forEach((species, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    speciesRow(ctx, game, species, 162 + col * 512, 132 + row * 116, 492);
  });
  const day = dayTotals(game.book);
  panel(ctx, 162, 604, 1004, 52, 0.9);
  text(
    ctx,
    'TODAY: ' + day.count + ' fish · ' + kgLabel(day.kgH) + ' kg · value ' + day.gross
      + ' · species ' + day.speciesFound + '/8 · lost ' + game.book.lostToday,
    664, 638, 24, '#ffe9b8', 'center', 600,
  );
  text(ctx, 'press L to close', 664, 690, 22, 'rgba(230,240,250,0.7)', 'center', 500);
}

export function drawEveningLedger(ctx, game) {
  const summary = summarizeEvening(game.book);
  journalFrame(ctx, 'EVENING LEDGER — DAY ' + game.dayNumber);

  // grade seal
  ctx.fillStyle = 'rgba(255,184,77,0.16)';
  ctx.beginPath(); ctx.arc(280, 240, 74, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffb84d';
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, summary.grade, 280, 268, 78, '#ffd98a', 'center');
  text(ctx, 'GRADE', 280, 340, 22, '#aee3ff', 'center');

  text(ctx, summary.gross + ' COINS', 410, 226, 66, '#ffffff');
  text(ctx, summary.fishCount + ' FISH · ' + kgLabel(summary.totalKgH) + ' KG', 410, 288, 52, '#ffd98a');
  text(ctx, summary.speciesFound + '/8 SPECIES', 410, 340, 40, '#aee3ff');

  if (summary.best) {
    const bestName = speciesById(summary.best.speciesId).name;
    text(ctx, 'Heaviest: ' + bestName + ' · ' + kgLabel(summary.best.kgH) + ' kg', 410, 388, 25, '#eef4fb', 'left', 600);
  }
  if (summary.mostValuable) {
    const valName = speciesById(summary.mostValuable.speciesId).name;
    text(ctx, 'Most valuable: ' + valName + ' · ' + summary.mostValuable.value + ' coins', 410, 420, 25, '#eef4fb', 'left', 600);
  }
  text(ctx, 'Wallet after settlement: ' + game.wallet.coins + ' coins', 410, 452, 25, '#8fe388', 'left', 600);

  // species records, two columns of four
  text(ctx, 'SPECIES RECORDS', 162, 500, 24, '#ffd98a');
  FISH_SPECIES.forEach((species, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 162 + col * 512;
    const y = 516 + row * 44;
    const record = game.book.journal[species.id];
    const found = record && record.count > 0;
    drawFishBySpecies(ctx, species.id, x + 52, y + 16, 84, { silhouette: !found });
    text(ctx, found ? species.name : '???', x + 118, y + 24, 21, found ? '#ffffff' : 'rgba(200,215,230,0.55)');
    text(
      ctx,
      found ? '×' + record.count + ' · best ' + kgLabel(record.bestKgH) + ' kg' : 'not yet',
      x + 492, y + 24, 20, '#aee3ff', 'right', 600,
    );
  });

  text(ctx, 'press ENTER for a new dusk — gear, wallet and journal carry over', 664, 716, 22, 'rgba(230,240,250,0.85)', 'center', 500);
}
