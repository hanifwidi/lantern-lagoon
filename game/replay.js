// The showcase replay: seed 18966 played with genuine inputs through
// the same stepGame a player uses — 900ms charges, a 360ms hook
// reaction, two deliberate misses, the reference fight policy, and a
// shop visit after the ninth catch. Screenshots freeze this replay at
// the spec's checkpoints; nothing is injected.

import { phaseIndexAtTick } from './fishing/dayClock.js';
import { referencePolicyHeld } from './fishing/fight.js';
import { biteElapsedMs } from './fishing/bites.js';
import { creelTotals, dayTotals } from './fishing/catches.js';

const SPOT_BY_PHASE = ['pier', 'channel', 'roots', 'pier'];
const MISS_CASTS = new Set([3, 9]);

function freshInput() {
  return { held: false, pressed: false, action: null };
}

function makeShowcaseBot() {
  return {
    readyTicks: 0,
    shopStage: 0, // 0 not yet, 1..6 scripted shop actions, 7 done
    shopped: false,
  };
}

function botInput(game, bot) {
  const input = freshInput();
  // castCount increments at release: during prep the upcoming cast is
  // castCount + 1; once the bobber is out, the cast being fished is
  // castCount itself.
  const upcomingCast = game.castCount + 1;
  const fishingCast = game.castCount;

  if (game.state === 'shop') {
    bot.shopStage += 1;
    if (bot.shopStage === 1) input.action = { type: 'shop', hit: { kind: 'sell' } };
    else if (bot.shopStage === 2) input.action = { type: 'shop', hit: { kind: 'rod', id: 'carbon' } }; // select + compare
    else if (bot.shopStage === 3) input.action = { type: 'shop', hit: { kind: 'rod', id: 'carbon' } }; // buy
    else if (bot.shopStage === 4) input.action = { type: 'shop', hit: { kind: 'lure', id: 'glow' } };
    else if (bot.shopStage === 5) { input.action = { type: 'closePanel' }; bot.shopped = true; }
    return input;
  }

  if (game.state === 'ready') {
    if (game.catchCount === 9 && !bot.shopped) {
      input.action = { type: 'openShop' };
      return input;
    }
    bot.readyTicks += 1;
    // Choose the spot for the phase the cast will splash down in.
    const splashPhase = phaseIndexAtTick(game.clock.activeTicks + 260);
    const wantSpot = SPOT_BY_PHASE[splashPhase];
    if (game.spotId !== wantSpot) {
      input.action = { type: 'spot', id: wantSpot };
      return input;
    }
    // 2s of cast prep including the charge: wait, then press.
    const chargeTarget = upcomingCast >= 12 ? 108 : 90;
    if (bot.readyTicks >= 200 - chargeTarget) {
      input.held = true;
      input.pressed = true;
      bot.readyTicks = 0;
    }
    return input;
  }

  if (game.state === 'charging') {
    const targetTicks = upcomingCast >= 12 ? 108 : 90;
    input.held = game.cast.chargeTicks < targetTicks;
    return input;
  }

  if (game.state === 'bite') {
    // The clock advances inside stepGame, so judge the elapsed time at
    // the tick this press will be processed: bite + 360ms exactly.
    if (!MISS_CASTS.has(fishingCast) && biteElapsedMs(game.bite, game.clock.activeTicks + 1) >= 360) {
      input.held = true;
      input.pressed = true;
    }
    return input;
  }

  if (game.state === 'fight') {
    input.held = referencePolicyHeld(game.fight);
    return input;
  }

  return input;
}

function replayStats(game, extra = {}) {
  const creel = creelTotals(game.book);
  const day = dayTotals(game.book);
  return {
    activeTicks: game.clock.activeTicks,
    activeSeconds: game.clock.activeTicks / 100,
    state: game.state,
    spotId: game.spotId,
    phaseIdx: game.clock.phaseIdx,
    casts: game.castCount,
    catches: game.catchCount,
    creelCount: creel.count,
    creelKgH: creel.kgH,
    creelValue: creel.value,
    gross: day.gross,
    speciesFound: day.speciesFound,
    wallet: game.wallet.coins,
    rodId: game.wallet.rodId,
    lureId: game.wallet.lureId,
    tension: Math.round(game.fight.tension / 100),
    tensionExact: game.fight.tension / 100,
    staminaPct: game.fight.staminaMax ? Math.round((game.fight.stamina / game.fight.staminaMax) * 1000) / 10 : 0,
    direction: game.fight.direction,
    breaching: game.fight.breachTicks >= 0,
    ...extra,
  };
}

export function runShowcaseReplay(game, shot, stepGame) {
  const bot = makeShowcaseBot();
  const MAX_TICKS = 60000;
  let ledgerTicks = 0;

  for (let i = 0; i < MAX_TICKS; i++) {
    const input = botInput(game, bot);
    stepGame(game, input);

    if (shot === 'cover' && game.clock.activeTicks >= 16450) {
      return replayStats(game, { checkpoint: 'cover-164.50s' });
    }
    if (shot === 'landed' && game.state === 'landing' && game.catchCount === 8 && game.landing && game.landing.ticks >= 100) {
      return replayStats(game, { checkpoint: 'catfish-landing', landedSpecies: game.landing.record.speciesId, landedKgH: game.landing.record.kgH });
    }
    if (shot === 'shop' && game.state === 'shop' && bot.shopStage >= 2) {
      return replayStats(game, { checkpoint: 'shop-after-sale', selectedRod: game.shopSelectedRod });
    }
    if (shot === 'ledger' && game.state === 'ledger') {
      ledgerTicks += 1;
      if (ledgerTicks >= 5) return replayStats(game, { checkpoint: 'evening-ledger' });
    }
  }
  return replayStats(game, { checkpoint: 'max-ticks-reached' });
}

// Full showcase run for oracle tests: play to the ledger and report.
export function runFullShowcase(game, stepGame) {
  const bot = makeShowcaseBot();
  const checkpoints = {};
  for (let i = 0; i < 60000; i++) {
    const input = botInput(game, bot);
    const before = game.catchCount;
    stepGame(game, input);
    if (game.catchCount === 7 && before === 6 && !checkpoints.landed7) checkpoints.landed7 = game.clock.activeTicks;
    if (game.castCount === 10 && game.state === 'waiting' && !checkpoints.coverSplash) checkpoints.coverSplash = game.bite.splashTick;
    if (game.catchCount === 8 && before === 7 && !checkpoints.catfishLanded) checkpoints.catfishLanded = game.clock.activeTicks;
    if (game.catchCount === 9 && before === 8 && !checkpoints.landed9) checkpoints.landed9 = game.clock.activeTicks;
    if (game.state === 'shop' && !checkpoints.shopAt) checkpoints.shopAt = game.clock.activeTicks;
    if (game.state === 'ledger') break;
  }
  const stats = replayStats(game);
  return {
    ...stats,
    checkpoints,
    ledger: game.book.today.map((f) => ({ speciesId: f.speciesId, kgH: f.kgH, value: f.value })),
    journal: game.book.journal,
  };
}
