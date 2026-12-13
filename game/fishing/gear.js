// Rods and lures: range decides which rings a cast can reach, the hook
// window decides how fast hands must be, and lures shift the species mix.

export const ROD_AND_LURE_STATS = {
  rods: [
    {
      id: 'bamboo', name: 'BAMBOO ROD', price: 0,
      range: 1.85, hookWindowMs: 900, nightBiteCutMs: 0,
      blurb: 'Near and Mid water. The kindest hook window.',
    },
    {
      id: 'carbon', name: 'CARBON ROD', price: 120,
      range: 3.0, hookWindowMs: 650, nightBiteCutMs: 0,
      blurb: 'Reaches the Far ring. Quick hands required.',
    },
    {
      id: 'nightrod', name: 'NIGHT ROD', price: 95,
      range: 2.05, hookWindowMs: 750, nightBiteCutMs: 800,
      blurb: 'Glow-tipped: night bites come 0.8s sooner.',
    },
  ],
  lures: [
    {
      id: 'shrimp', name: 'SHRIMP BAIT', price: 0,
      blurb: 'Bottom fish and catfish trust it.',
    },
    {
      id: 'spinner', name: 'SPINNER', price: 45,
      blurb: 'Flash for archerfish and snakehead.',
    },
    {
      id: 'glow', name: 'GLOW JIG', price: 70,
      blurb: 'Calls eel and koi out of the dark.',
    },
  ],
};

export const REPAIR_PRICE = 8;
export const RESPLICE_TICKS = 600; // 6 active seconds, free

export function rodById(id) {
  return ROD_AND_LURE_STATS.rods.find((r) => r.id === id) || ROD_AND_LURE_STATS.rods[0];
}

export function lureById(id) {
  return ROD_AND_LURE_STATS.lures.find((l) => l.id === id) || ROD_AND_LURE_STATS.lures[0];
}

export function rodReachLabel(rod) {
  if (rod.range >= 3.0) return 'NEAR · MID · FAR';
  if (rod.range > 2.0) return 'NEAR · MID · FAR EDGE';
  return 'NEAR · MID';
}
