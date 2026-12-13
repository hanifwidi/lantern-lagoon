// The eight lagoon species: size ranges, value, fight class and bite
// temperament. Weights are integer hundredths of a kilogram throughout.

export const FISH_SPECIES = [
  {
    id: 'rasbora', name: 'Silver Rasbora', kgMinH: 8, kgMaxH: 24, cmMin: 12, cmMax: 22,
    coinsPerKg: 50, stars: 1, fightClass: 'Small', temperament: 'Bold',
    hint: 'Silver flash in the shallows at golden hour.',
  },
  {
    id: 'perch', name: 'Glass Perch', kgMinH: 14, kgMaxH: 44, cmMin: 15, cmMax: 27,
    coinsPerKg: 36, stars: 1, fightClass: 'Small', temperament: 'Cautious',
    hint: 'Translucent; you can see its spine in the light.',
  },
  {
    id: 'archer', name: 'Spotted Archerfish', kgMinH: 35, kgMaxH: 85, cmMin: 22, cmMax: 36,
    coinsPerKg: 32, stars: 2, fightClass: 'Medium', temperament: 'Bold',
    hint: 'Black patches, upturned mouth; hunts the channel at sunset.',
  },
  {
    id: 'catfish', name: 'Mangrove Catfish', kgMinH: 120, kgMaxH: 360, cmMin: 45, cmMax: 85,
    coinsPerKg: 12, stars: 3, fightClass: 'Large', temperament: 'Feint',
    hint: 'Broad head, long barbels. Fakes its nibbles; low tide brings giants.',
  },
  {
    id: 'gourami', name: 'Golden Gourami', kgMinH: 45, kgMaxH: 105, cmMin: 24, cmMax: 40,
    coinsPerKg: 28, stars: 2, fightClass: 'Medium', temperament: 'Cautious',
    hint: 'A golden oval with threadlike fins, fond of the pier.',
  },
  {
    id: 'snakehead', name: 'Giant Snakehead', kgMinH: 250, kgMaxH: 650, cmMin: 58, cmMax: 100,
    coinsPerKg: 11, stars: 4, fightClass: 'Trophy', temperament: 'Bold',
    hint: 'Long, mottled, huge mouth. Far channel, spinner, hold on.',
  },
  {
    id: 'eel', name: 'Night Eel', kgMinH: 80, kgMaxH: 200, cmMin: 55, cmMax: 105,
    coinsPerKg: 23, stars: 3, fightClass: 'Large', temperament: 'Shy',
    hint: 'A ribbon in the dark; the glow jig calls it out.',
  },
  {
    id: 'koi', name: 'Lantern Koi', kgMinH: 180, kgMaxH: 420, cmMin: 48, cmMax: 84,
    coinsPerKg: 24, stars: 5, fightClass: 'Trophy', temperament: 'Shy',
    hint: 'White-gold with vermilion patches. Pier, night, glow jig.',
  },
];

export const FIGHT_CLASSES = {
  Small: { staminaTenths: 400, runPull: 12, deepPull: 18 },
  Medium: { staminaTenths: 700, runPull: 18, deepPull: 24 },
  Large: { staminaTenths: 1000, runPull: 24, deepPull: 30 },
  Trophy: { staminaTenths: 1400, runPull: 28, deepPull: 34 },
};

// Nibbles before the real bite, the gaps between them, and how long a
// false dip lasts. Durations in 10ms units where sampled.
export const TEMPERAMENTS = {
  Bold: { nibbleMin: 1, nibbleMax: 1, gapMinU: 35, gapMaxU: 55, dipMs: 120 },
  Cautious: { nibbleMin: 2, nibbleMax: 2, gapMinU: 45, gapMaxU: 70, dipMs: 160 },
  Feint: { nibbleMin: 2, nibbleMax: 3, gapMinU: 60, gapMaxU: 80, dipMs: 240 },
  Shy: { nibbleMin: 1, nibbleMax: 3, gapMinU: 45, gapMaxU: 75, dipMs: 180 },
};

export function speciesById(id) {
  return FISH_SPECIES.find((s) => s.id === id) || FISH_SPECIES[0];
}

export function roundHalfUp(x) {
  return Math.floor(x + 0.5);
}

// Length follows the weight inside the species' original full range,
// even when low tide narrows the weight range a catfish can roll.
export function lengthForWeight(species, kgH) {
  const t = (kgH - species.kgMinH) / (species.kgMaxH - species.kgMinH);
  return roundHalfUp(species.cmMin + t * (species.cmMax - species.cmMin));
}

export function valueForWeight(species, kgH) {
  return roundHalfUp((kgH / 100) * species.coinsPerKg);
}

export function kgLabel(kgH) {
  return (kgH / 100).toFixed(2);
}
