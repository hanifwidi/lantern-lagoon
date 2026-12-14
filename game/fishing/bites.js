// Reading the bite: drift, false dips, then the one true plunge.
// Only the plunge fully submerges the float, and only a fresh press
// inside the rod's hook window sets the hook. Early spooks the fish;
// late loses the bait; a held button never hooks.

import { TEMPERAMENTS, lengthForWeight, valueForWeight } from './species.js';
import { pickSpeciesIndex, weightRangeFor } from './habitat.js';
import { FISH_SPECIES } from './species.js';
import { rodById } from './gear.js';
import { tideAt } from './dayClock.js';

// Splashdown to real bite, in 10ms units, per lure and light phase.
export const BITE_WAIT_UNITS = {
  shrimp: [[480, 800], [420, 700], [520, 820], [700, 1100]],
  spinner: [[400, 680], [380, 620], [560, 800], [800, 1200]],
  glow: [[700, 1000], [600, 900], [400, 640], [380, 620]],
};
export const MIN_WAIT_MS = 3000;

export function makeBiteState() {
  return {
    phase: 'none', // none | waiting | bite | spooked | stolen
    species: null,
    kgH: 0, cm: 0, value: 0,
    splashTick: 0,
    biteTick: 0, // tick the real plunge begins
    windowMs: 900,
    hookResponseMs: 0, // plunge to hook press, set when the hook lands
    // Conditions locked in at splashdown, for the fight HUD to explain
    // why this fish, at this size, came from this water at this hour.
    splashSpotId: '',
    splashTideLabel: '',
    splashPhaseIdx: 0,
    splashZoneId: '',
    splashRodId: '',
    weightMinH: 0, // the weight range the roll actually used
    weightMaxH: 0,
    nibbles: [], // { atTick, dipMs, feint }
    events: [],
  };
}

// Draw order is fixed: species, weight, wait, nibble count (drawn even
// when fixed), then one gap per nibble. The sequence is scheduled
// backward from the sampled real-bite moment.
export function scheduleNibbleAndBite(bite, game) {
  const { rng, clock, spotId, lureId, rodId } = game;
  const phaseIdx = clock.phaseIdx;
  const zoneId = game.cast.zoneId;

  const speciesIdx = pickSpeciesIndex(rng, spotId, phaseIdx, zoneId, lureId);
  const species = FISH_SPECIES[speciesIdx];

  const tide = tideAt(clock.activeTicks);
  const range = weightRangeFor(species, spotId, tide.label);
  const kgH = rng.intRange(range.minH, range.maxH);

  const [waitLo, waitHi] = BITE_WAIT_UNITS[lureId][phaseIdx];
  let waitMs = rng.intRange(waitLo, waitHi) * 10;
  const rod = rodById(rodId);
  if (phaseIdx === 3 && rod.nightBiteCutMs > 0) waitMs -= rod.nightBiteCutMs;
  waitMs = Math.max(MIN_WAIT_MS, waitMs);

  const temperament = TEMPERAMENTS[species.temperament];
  const nibbleCount = rng.intRange(temperament.nibbleMin, temperament.nibbleMax);
  const gapsMs = [];
  for (let i = 0; i < nibbleCount; i++) {
    gapsMs.push(rng.intRange(temperament.gapMinU, temperament.gapMaxU) * 10);
  }

  bite.species = species;
  bite.kgH = kgH;
  bite.cm = lengthForWeight(species, kgH);
  bite.value = valueForWeight(species, kgH);
  bite.splashTick = clock.activeTicks;
  bite.biteTick = clock.activeTicks + Math.round(waitMs / 10);
  bite.windowMs = rod.hookWindowMs;
  bite.hookResponseMs = 0;
  bite.splashSpotId = spotId;
  bite.splashTideLabel = tide.label;
  bite.splashPhaseIdx = phaseIdx;
  bite.splashZoneId = zoneId;
  bite.splashRodId = rodId;
  bite.weightMinH = range.minH;
  bite.weightMaxH = range.maxH;
  bite.phase = 'waiting';
  bite.events = [];

  bite.nibbles = [];
  let cursor = bite.biteTick;
  for (let k = nibbleCount - 1; k >= 0; k--) {
    cursor -= Math.round(gapsMs[k] / 10);
    bite.nibbles[k] = {
      atTick: cursor,
      dipMs: temperament.dipMs,
      feint: species.temperament === 'Feint',
    };
  }
  return bite;
}

export function biteElapsedMs(bite, activeTicks) {
  return (activeTicks - bite.biteTick) * 10;
}

// What the float is doing right now, for the renderer and the player:
// drift, a false dip (with depth in px), or the full plunge.
export function floatStateAt(bite, activeTicks) {
  if (bite.phase === 'bite') return { kind: 'plunge', dipPx: 32 };
  if (bite.phase !== 'waiting') return { kind: 'drift', dipPx: 0 };
  for (const nibble of bite.nibbles) {
    const start = nibble.atTick;
    const end = start + Math.round(nibble.dipMs / 10);
    if (activeTicks >= start && activeTicks < end) {
      return { kind: nibble.feint ? 'feint' : 'nibble', dipPx: nibble.feint ? 16 : 9 };
    }
  }
  return { kind: 'drift', dipPx: 0 };
}

// Advance the bite machine one tick. pressEdge is a fresh press this
// tick. Returns events: nibble, bite, hooked, spooked, stolen.
export function biteTick(bite, activeTicks, pressEdge) {
  bite.events = [];
  if (bite.phase === 'waiting') {
    for (const nibble of bite.nibbles) {
      if (activeTicks === nibble.atTick) bite.events.push('nibble');
    }
    if (activeTicks >= bite.biteTick) {
      bite.phase = 'bite';
      bite.events.push('bite');
    } else if (pressEdge) {
      bite.phase = 'spooked';
      bite.events.push('spooked');
      return bite.events;
    }
  }
  if (bite.phase === 'bite') {
    const elapsed = biteElapsedMs(bite, activeTicks);
    if (elapsed >= bite.windowMs) {
      bite.phase = 'stolen';
      bite.events.push('stolen');
    } else if (pressEdge) {
      bite.phase = 'hooked';
      bite.hookResponseMs = elapsed;
      bite.events.push('hooked');
    }
  }
  return bite.events;
}

export function clearBite(bite) {
  bite.phase = 'none';
  bite.species = null;
  bite.hookResponseMs = 0;
  bite.splashSpotId = '';
  bite.splashTideLabel = '';
  bite.splashZoneId = '';
  bite.splashRodId = '';
  bite.weightMinH = 0;
  bite.weightMaxH = 0;
  bite.nibbles = [];
  bite.events = [];
}
