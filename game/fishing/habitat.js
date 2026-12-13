// Where each species lives: spot, light phase, cast zone and lure each
// multiply into one weight per species. A zero anywhere means absent.

import { FISH_SPECIES } from './species.js';

export const SPOTS = [
  { id: 'roots', name: 'MANGROVE ROOTS', short: 'Roots' },
  { id: 'channel', name: 'OPEN CHANNEL', short: 'Channel' },
  { id: 'pier', name: 'LANTERN PIER', short: 'Pier' },
];

export const ZONES = [
  { id: 'near', name: 'NEAR', from: 0.25, to: 1.0 },
  { id: 'mid', name: 'MID', from: 1.0, to: 2.0 },
  { id: 'far', name: 'FAR', from: 2.0, to: 3.0 },
];

export function zoneOfDistance(d) {
  if (d < 1.0) return 'near';
  if (d < 2.0) return 'mid';
  return 'far';
}

// Factor tables in FISH_SPECIES order.
const SPOT_FACTORS = {
  roots: [5, 4, 4, 7, 3, 1, 3, 0],
  channel: [2, 4, 7, 1, 1, 7, 6, 0],
  pier: [6, 5, 3, 1, 6, 1, 2, 3],
};
const PHASE_FACTORS = [
  [5, 4, 3, 1, 2, 1, 0, 0], // golden
  [3, 4, 5, 2, 4, 3, 1, 0], // sunset
  [1, 2, 2, 5, 4, 4, 3, 0], // blue
  [1, 1, 0, 3, 1, 1, 6, 1], // lantern night
];
const ZONE_FACTORS = {
  near: [5, 3, 1, 2, 4, 0, 1, 1],
  mid: [2, 4, 4, 4, 3, 1, 3, 3],
  far: [0, 1, 3, 1, 0, 5, 4, 2],
};
const LURE_FACTORS = {
  shrimp: [4, 3, 2, 4, 3, 1, 2, 1],
  spinner: [2, 3, 5, 1, 1, 4, 1, 1],
  glow: [1, 1, 1, 2, 2, 1, 5, 5],
};

export function calculateSpeciesWeights(spotId, phaseIdx, zoneId, lureId) {
  const spot = SPOT_FACTORS[spotId];
  const phase = PHASE_FACTORS[phaseIdx];
  const zone = ZONE_FACTORS[zoneId];
  const lure = LURE_FACTORS[lureId];
  return FISH_SPECIES.map((_, i) => spot[i] * phase[i] * zone[i] * lure[i]);
}

export function totalWeight(weights) {
  return weights.reduce((a, b) => a + b, 0);
}

export function pickSpeciesIndex(rng, spotId, phaseIdx, zoneId, lureId) {
  return rng.weightedIndex(calculateSpeciesWeights(spotId, phaseIdx, zoneId, lureId));
}

// Low tide at the roots exposes the big catfish: minimum 2.40 kg.
export function weightRangeFor(species, spotId, tide) {
  if (species.id === 'catfish' && spotId === 'roots' && tide === 'LOW') {
    return { minH: 240, maxH: species.kgMaxH };
  }
  return { minH: species.kgMinH, maxH: species.kgMaxH };
}
