// LANTERN LAGOON — one dusk of fishing on a mangrove lagoon.
// Cast into three rings of water, read the float's lies, fight the fish
// on line tension, fill the creel, and close the day with a ledger.
// The simulation ticks every 10ms; rendering only reads the state.

import { createSeededRandom, seedFromUrl } from './random.js';
import {
  makeEveningClock, advanceEveningClock, isClosingTime, windAt, tideAt, PHASES,
} from './fishing/dayClock.js';
import {
  makeCastState, beginCharge, projectedLanding, releaseCast, flightTick, castSnags,
  waterXForDistance, surfaceYForDistance,
} from './fishing/casting.js';
import { makeBiteState, scheduleNibbleAndBite, biteTick, floatStateAt, clearBite, biteElapsedMs } from './fishing/bites.js';
import { makeFightState, beginFight, updateLineTension, breachPose } from './fishing/fight.js';
import { makeCatchBook, landAndRecordCatch, startNewEvening, creelTotals } from './fishing/catches.js';
import { makeWallet, sellCreel, buyRod, buyLure, repairLine } from './economy/shop.js';
import { rodTipFor, drawAnglerAndBentRod, drawLineToMouth } from './art/angler.js';
import { drawMangroveLagoon, drawPier, drawFireflies, VIEW } from './art/lagoon.js';
import { drawWaterReflections, drawCastZones, drawLandingMarker, drawRipples, drawExposedRoots } from './art/water.js';
import { drawFishBySpecies, fishMouthPoint, fishLengthForCatch } from './art/fish.js';
import { drawFloat, drawBiteRings, drawNibbleRipple, drawSplashBurst, drawBreachAndSplash, drawBreachForeground, drawDepartingWake } from './art/effects.js';
import { drawFishingHud, drawLandingPresentation, drawBrokenLinePanel, drawRespliceProgress, SPOT_CHIPS } from './ui/fishingHud.js';
import { drawSpeciesJournal, drawEveningLedger } from './ui/journal.js';
import { drawGearComparison, shopHitTest } from './ui/tackleShop.js';
import { initFishingAudio, playFishingSound, startLagoonAmbience } from './audio.js';
import { runShowcaseReplay } from './replay.js';

export const LANDING_TICKS = 200;
export const SPOOK_TICKS = 150;
export const STOLEN_TICKS = 200;
export const SNAG_TICKS = 250;

export function createGame(seed) {
  return {
    rng: createSeededRandom(seed),
    clock: makeEveningClock(),
    cast: makeCastState(),
    bite: makeBiteState(),
    fight: makeFightState(),
    book: makeCatchBook(),
    wallet: makeWallet(),
    spotId: 'pier',
    get rodId() { return this.wallet.rodId; },
    get lureId() { return this.wallet.lureId; },
    state: 'ready',
    returnTo: 'ready',
    stateTicks: 0,
    tick: 0,
    dayNumber: 1,
    projected: { distance: 0.25, zoneId: 'near', power: 0 },
    floatKind: 'drift',
    landing: null,
    message: '',
    messageTicks: 0,
    ripples: [],
    splashes: [],
    shopSelectedRod: 'bamboo',
    lastSale: null,
    audio: false,
    reelSoundTicks: 0,
    castCount: 0,
    catchCount: 0,
  };
}

function say(game, text, ticks = 260) {
  game.message = text;
  game.messageTicks = ticks;
}

function sound(game, name) {
  if (game.audio) playFishingSound(name);
}

function addRipple(game, x, y, size = 30, lifeTicks = 80) {
  game.ripples.push({ x, y, size, lifeTicks, ageTicks: 0 });
}

function addSplash(game, x, y, power = 1, count = 20) {
  game.splashes.push({ x, y, seedTick: game.tick, ageTicks: 0, power, count });
}

function enterState(game, state, ticks = 0) {
  game.state = state;
  game.stateTicks = ticks;
}

function settleEvening(game) {
  sellCreel(game.wallet, game.book); // auto-sell whatever is left
  enterState(game, 'ledger');
}

function startNewDay(game) {
  game.dayNumber += 1;
  game.clock = makeEveningClock();
  startNewEvening(game.book);
  game.cast = makeCastState();
  clearBite(game.bite);
  game.fight.active = false;
  game.landing = null;
  game.castCount = 0;
  game.catchCount = 0;
  enterState(game, 'ready');
  say(game, 'Day ' + game.dayNumber + ' — a new dusk over the lagoon.', 320);
}

export function applyShopAction(game, action) {
  const { wallet, book } = game;
  let result = 'poor';
  if (action.kind === 'sell') {
    const before = creelTotals(book);
    const got = sellCreel(wallet, book);
    result = got > 0 ? 'sold' : 'empty';
    if (got > 0) {
      game.lastSale = { count: before.count, kgH: before.kgH, value: got };
      say(game, 'Sold the creel for ' + got + ' coins.', 240);
    }
  } else if (action.kind === 'rod') {
    if (game.shopSelectedRod !== action.id && wallet.rodId !== action.id && !wallet.ownedRods.includes(action.id)) {
      game.shopSelectedRod = action.id;
      return 'selected';
    }
    result = buyRod(wallet, action.id);
    game.shopSelectedRod = action.id;
  } else if (action.kind === 'lure') {
    result = buyLure(wallet, action.id);
  } else if (action.kind === 'repair') {
    result = repairLine(wallet);
    if (result === 'repaired' && game.state === 'shop' && game.returnTo === 'broken') game.returnTo = 'ready';
  }
  if (result === 'poor') { say(game, 'Not enough coins — sell some fish first.', 240); sound(game, 'denied'); }
  else if (result === 'empty') sound(game, 'denied');
  else sound(game, 'coin');
  return result;
}

function handleAction(game, action) {
  if (!action) return;
  if (action.type === 'spot') {
    if (game.state === 'ready' || game.state === 'broken') game.spotId = action.id;
  } else if (action.type === 'openShop') {
    if (game.state === 'ready' || game.state === 'broken') {
      game.returnTo = game.state;
      game.shopSelectedRod = game.wallet.rodId;
      enterState(game, 'shop');
    }
  } else if (action.type === 'openJournal') {
    if (game.state === 'ready' || game.state === 'broken') {
      game.returnTo = game.state;
      enterState(game, 'journal');
    }
  } else if (action.type === 'closePanel') {
    if (game.state === 'shop' || game.state === 'journal') enterState(game, game.returnTo);
  } else if (action.type === 'shop') {
    if (game.state === 'shop') applyShopAction(game, action.hit);
  } else if (action.type === 'repair') {
    if (game.state === 'broken') {
      const result = repairLine(game.wallet);
      if (result === 'repaired') { sound(game, 'coin'); enterState(game, 'ready'); }
      else if (result === 'poor') { say(game, 'No coins for repair — re-splice free (F).', 260); sound(game, 'denied'); }
    }
  } else if (action.type === 'resplice') {
    if (game.state === 'broken') enterState(game, 'resplice', 600);
  } else if (action.type === 'nextDay') {
    if (game.state === 'ledger') startNewDay(game);
  }
}

// One 10ms simulation tick. input: { held, pressed, action }.
export function stepGame(game, input) {
  game.tick += 1;
  const paused = game.state === 'shop' || game.state === 'journal' || game.state === 'ledger';
  advanceEveningClock(game.clock, paused);
  if (game.messageTicks > 0) game.messageTicks -= 1;
  for (const r of game.ripples) r.ageTicks += 1;
  game.ripples = game.ripples.filter((r) => r.ageTicks < r.lifeTicks);
  for (const s of game.splashes) s.ageTicks += 1;
  game.splashes = game.splashes.filter((s) => s.ageTicks < 70);

  handleAction(game, input.action);
  const { cast, bite, fight } = game;

  switch (game.state) {
    case 'ready': {
      if (isClosingTime(game.clock)) { settleEvening(game); break; }
      if (input.pressed && !game.wallet.lineBroken) {
        beginCharge(cast, windAt(game.clock.activeTicks));
        cast.chargeTicks = 1;
        game.projected = projectedLanding(cast, game.rodId);
        enterState(game, 'charging');
      }
      break;
    }
    case 'charging': {
      if (!input.held) {
        releaseCast(cast, game.rodId, rodTipFor(0.15));
        game.castCount += 1;
        sound(game, 'cast');
        enterState(game, 'flying');
      } else {
        cast.chargeTicks += 1;
        game.projected = projectedLanding(cast, game.rodId);
      }
      break;
    }
    case 'flying': {
      const splashed = flightTick(cast);
      if (splashed) {
        addRipple(game, cast.landX, cast.landY + 4, 38, 90);
        addSplash(game, cast.landX, cast.landY, 0.55, 10);
        sound(game, 'plop');
        if (castSnags(game.spotId, cast.distance, game.clock.activeTicks)) {
          say(game, 'Snagged in the roots!', 240);
          enterState(game, 'snagged', SNAG_TICKS);
        } else {
          scheduleNibbleAndBite(bite, game);
          enterState(game, 'waiting');
        }
      }
      break;
    }
    case 'waiting':
    case 'bite': {
      const events = biteTick(bite, game.clock.activeTicks, input.pressed);
      const floatNow = floatStateAt(bite, game.clock.activeTicks);
      game.floatKind = floatNow.kind;
      for (const ev of events) {
        if (ev === 'nibble') {
          addRipple(game, cast.landX, cast.landY + 3, 18, 60);
          sound(game, 'nibble');
        } else if (ev === 'bite') {
          game.state = 'bite';
          addSplash(game, cast.landX, cast.landY, 0.7, 12);
          sound(game, 'bite');
        } else if (ev === 'hooked') {
          // The hook lands at this tick boundary; the fight's first
          // 10ms update runs on the next tick, held from the press.
          beginFight(fight, bite, cast.distance);
          sound(game, 'hook');
          enterState(game, 'fight');
        } else if (ev === 'spooked') {
          game.book.lostToday += 1;
          say(game, 'Too early — spooked. Wait for the plunge.', 260);
          sound(game, 'spook');
          enterState(game, 'spooked', SPOOK_TICKS);
        } else if (ev === 'stolen') {
          game.book.lostToday += 1;
          say(game, 'Too slow — the bait is gone.', 260);
          sound(game, 'slip');
          enterState(game, 'stolen', STOLEN_TICKS);
        }
      }
      break;
    }
    case 'fight': {
      const events = updateLineTension(fight, game.rng, input.held);
      if (input.held && game.audio) {
        game.reelSoundTicks -= 1;
        if (game.reelSoundTicks <= 0) { game.reelSoundTicks = 9; sound(game, 'reel'); }
      }
      for (const ev of events) {
        if (ev === 'breach') sound(game, 'breach');
        if (ev === 'splash') addRipple(game, fight.fishX, fight.surfaceY + 4, 60, 100);
        if (ev === 'caught') {
          const record = landAndRecordCatch(game.book, fight);
          game.catchCount += 1;
          game.landing = { record, speciesName: fight.species.name, ticks: 0 };
          addSplash(game, fight.fishX, fight.surfaceY, 1.2, 24);
          sound(game, fight.species.stars >= 4 ? 'catchBig' : 'catch1');
          enterState(game, 'landing', LANDING_TICKS);
        } else if (ev === 'snapped') {
          game.wallet.lineBroken = true;
          game.book.lostToday += 1;
          say(game, 'The line snapped!', 280);
          sound(game, 'snap');
          enterState(game, 'broken');
        } else if (ev === 'slipped') {
          game.book.lostToday += 1;
          say(game, 'It slipped the hook — keep gentle tension.', 260);
          sound(game, 'slip');
          enterState(game, 'escaped', 110);
        } else if (ev === 'escaped') {
          game.book.lostToday += 1;
          say(game, 'It fought free after 40 seconds.', 260);
          enterState(game, 'escaped', 110);
        }
      }
      break;
    }
    case 'landing': {
      if (game.landing) game.landing.ticks += 1;
      game.stateTicks -= 1;
      if (game.stateTicks <= 0) {
        game.landing = null;
        enterState(game, 'ready');
      }
      break;
    }
    case 'spooked':
    case 'stolen':
    case 'snagged':
    case 'escaped': {
      game.stateTicks -= 1;
      if (game.stateTicks <= 0) {
        clearBite(bite);
        enterState(game, 'ready');
      }
      break;
    }
    case 'resplice': {
      game.stateTicks -= 1;
      if (game.stateTicks <= 0) {
        game.wallet.lineBroken = false;
        say(game, 'Line re-spliced. Fish on.', 220);
        enterState(game, 'ready');
      }
      break;
    }
    default:
      break;
  }
}

// ---------- rendering ----------
export function drawGame(ctx, game) {
  const timeSec = game.tick / 100;
  const sky = drawMangroveLagoon(ctx, game.clock, timeSec);
  const fight = game.fight;
  const breach = fight.active ? breachPose(fight) : null;
  const fracture = breach
    ? { y: fight.surfaceY, x: fight.fishX, len: fishLengthForCatch(fight.kgH), strength: Math.sin(breach.t * Math.PI) }
    : null;
  drawWaterReflections(ctx, sky, game.clock, timeSec, fracture);

  const activeZone = game.state === 'charging'
    ? game.projected.zoneId
    : (game.state === 'waiting' || game.state === 'bite' || game.state === 'fight') ? game.cast.zoneId : null;
  // The zone map belongs to the cast decision: during the fight it
  // would only compete with the fish, the landing modal owns its
  // frame, and the shop and ledger carry their own readings.
  if (game.state !== 'fight' && game.state !== 'shop' && game.state !== 'ledger' && game.state !== 'landing') {
    drawCastZones(ctx, activeZone, game.state === 'charging');
  }
  if (game.spotId === 'roots') drawExposedRoots(ctx, game.clock, tideAt(game.clock.activeTicks).label);
  drawRipples(ctx, game.ripples);
  drawPier(ctx, game.clock, timeSec);

  // fish under or over the surface
  let mouth = null;
  if (fight.active) {
    const len = fishLengthForCatch(fight.kgH);
    const flip = fight.direction === 'left';
    const wag = Math.sin(game.tick * 0.5) * 0.6;
    if (breach) {
      const fishY = fight.surfaceY - breach.lift;
      drawBreachAndSplash(ctx, fight.fishX, fight.surfaceY, breach.t, game.tick - fight.breachTicks);
      // The body turns around its mouth: the mouth holds the point the
      // line pulls on, and the tail swings down toward the water.
      const ang = flip ? -breach.angle : breach.angle;
      const mouthHold = fishMouthPoint(fight.fishX, fishY, len, flip, 0);
      const swung = fishMouthPoint(0, 0, len, flip, ang);
      drawFishBySpecies(ctx, fight.species.id, mouthHold.x - swung.x, mouthHold.y - swung.y, len, {
        flip, wag, angle: ang, rimLight: true,
      });
      // spray in front of the body it burst from
      drawBreachForeground(ctx, fight.fishX, fight.surfaceY, breach.t, game.tick - fight.breachTicks);
      mouth = mouthHold;
    } else {
      drawFishBySpecies(ctx, fight.species.id, fight.fishX, fight.fishY, len, { flip, wag, silhouette: true });
      mouth = fishMouthPoint(fight.fishX, fight.fishY, len, flip, 0);
    }
  }

  const bend = fight.active ? fight.tension / 10000 : game.state === 'charging' ? 0.22 : 0.06;
  const tip = drawAnglerAndBentRod(ctx, bend, timeSec, game.state === 'charging');

  if (game.state === 'charging') {
    const projected = game.projected;
    const px = waterXForDistance(projected.distance);
    const py = surfaceYForDistance(projected.distance);
    drawLandingMarker(ctx, px, py, castSnags(game.spotId, projected.distance, game.clock.activeTicks), timeSec);
  } else if (game.state === 'flying') {
    drawLineToMouth(ctx, tip, { x: game.cast.x, y: game.cast.y }, 0.15);
    drawFloat(ctx, game.cast.x, game.cast.y, 0, timeSec);
  } else if (game.state === 'waiting' || game.state === 'bite') {
    const floatNow = floatStateAt(game.bite, game.clock.activeTicks);
    drawLineToMouth(ctx, tip, { x: game.cast.landX, y: game.cast.landY - floatNow.dipPx }, 0.1);
    if (game.state === 'bite') {
      drawBiteRings(ctx, game.cast.landX, game.cast.landY, biteElapsedMs(game.bite, game.clock.activeTicks));
      drawFloat(ctx, game.cast.landX, game.cast.landY, 30, timeSec);
    } else {
      drawFloat(ctx, game.cast.landX, game.cast.landY, floatNow.dipPx, timeSec);
      if (floatNow.kind === 'nibble' || floatNow.kind === 'feint') {
        drawNibbleRipple(ctx, game.cast.landX, game.cast.landY, 120);
      }
    }
  } else if (game.state === 'fight' && mouth) {
    drawLineToMouth(ctx, tip, mouth, fight.tension / 10000);
  } else if (game.state === 'stolen') {
    drawDepartingWake(ctx, game.cast.landX, game.cast.landY, 60 - game.stateTicks / 3, 1);
  }

  for (const s of game.splashes) drawSplashBurst(ctx, s.x, s.y, s.ageTicks, s.seedTick, s.power, s.count);
  drawFireflies(ctx, game.clock, timeSec);

  if (game.state === 'shop') {
    drawGearComparison(ctx, game);
    return;
  }
  // The ledger is the day closed and counted: no gameplay HUD behind
  // it, only the lagoon going dark around the journal page.
  if (game.state === 'ledger') {
    drawEveningLedger(ctx, game);
    return;
  }
  // The landing presentation stands alone: no spot chips, wind or
  // footer behind the modal — the fish and its numbers own the frame.
  if (game.state === 'landing') {
    drawLandingPresentation(ctx, game);
    return;
  }
  drawFishingHud(ctx, game);
  if (game.state === 'broken') drawBrokenLinePanel(ctx, game);
  if (game.state === 'resplice') drawRespliceProgress(ctx, game);
  if (game.state === 'journal') drawSpeciesJournal(ctx, game);
  void PHASES;
}

// ---------- browser boot ----------
export function startFishingGame() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const status = document.getElementById('status');
  const params = new URLSearchParams(location.search);
  const seed = seedFromUrl();
  const shot = params.get('shot');
  const game = createGame(seed);

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
    canvas.width = VIEW.w;
    canvas.height = VIEW.h;
    canvas.style.width = Math.floor(VIEW.w * scale) + 'px';
    canvas.style.height = Math.floor(VIEW.h * scale) + 'px';
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  if (shot) {
    const stats = runShowcaseReplay(game, shot, stepGame);
    drawGame(ctx, game);
    window.__LANTERN_SHOT__ = { ready: true, shot, ...stats };
    status.textContent = 'Lantern Lagoon showcase scene: ' + shot;
    return;
  }

  game.audio = true;
  say(game, 'Hold to charge a cast. Release to throw.', 360);
  let held = false;
  let pressed = false;
  let pendingAction = null;

  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (VIEW.w / rect.width),
      y: (event.clientY - rect.top) * (VIEW.h / rect.height),
    };
  }

  canvas.addEventListener('mousedown', (event) => {
    initFishingAudio();
    startLagoonAmbience();
    const { x, y } = toGameCoords(event);
    if (game.state === 'shop') {
      const hit = shopHitTest(x, y);
      if (hit) pendingAction = { type: 'shop', hit };
      else if (x < 756) pendingAction = { type: 'closePanel' };
      return;
    }
    if (game.state === 'journal') { pendingAction = { type: 'closePanel' }; return; }
    if (game.state === 'ledger') { pendingAction = { type: 'nextDay' }; return; }
    for (const chip of SPOT_CHIPS) {
      if (x >= chip.x && x <= chip.x + chip.w && y >= chip.y && y <= chip.y + chip.h) {
        pendingAction = { type: 'spot', id: chip.id };
        return;
      }
    }
    held = true;
    pressed = true;
  });
  window.addEventListener('mouseup', () => { held = false; });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    initFishingAudio();
    startLagoonAmbience();
    const key = event.key.toLowerCase();
    if (key === ' ') { held = true; pressed = true; event.preventDefault(); }
    if (key === '1') pendingAction = { type: 'spot', id: 'roots' };
    if (key === '2') pendingAction = { type: 'spot', id: 'channel' };
    if (key === '3') pendingAction = { type: 'spot', id: 'pier' };
    if (key === 'b') pendingAction = game.state === 'shop' ? { type: 'closePanel' } : { type: 'openShop' };
    if (key === 'l') pendingAction = game.state === 'journal' ? { type: 'closePanel' } : { type: 'openJournal' };
    if (key === 'r') pendingAction = { type: 'repair' };
    if (key === 'f') pendingAction = { type: 'resplice' };
    if (key === 'enter') pendingAction = { type: 'nextDay' };
    if (key === 'escape') pendingAction = { type: 'closePanel' };
  });
  window.addEventListener('keyup', (event) => {
    if (event.key === ' ') held = false;
  });

  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min(120, now - last);
    last = now;
    let guard = 0;
    while (accumulator >= 10 && guard < 12) {
      accumulator -= 10;
      guard += 1;
      stepGame(game, { held, pressed, action: pendingAction });
      pressed = false;
      pendingAction = null;
    }
    drawGame(ctx, game);
    status.textContent = 'Lantern Lagoon. State: ' + game.state + '.';
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') {
  startFishingGame();
}
