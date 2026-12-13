// Committing a catch: exactly one record is written when a fish lands,
// and the creel, journal, day gross and sale value all derive from it.
// No screen keeps its own counter.

export function makeCatchBook() {
  return {
    creel: [], // unsold catches: { speciesId, kgH, cm, value }
    today: [], // every catch landed this evening, sold or not
    journal: {}, // lifetime: speciesId -> { count, bestKgH }
    lostToday: 0,
  };
}

// Land the fish: write the single committed record and return it.
export function landAndRecordCatch(book, fight) {
  const record = {
    speciesId: fight.species.id,
    kgH: fight.kgH,
    cm: fight.cm,
    value: fight.value,
    stars: fight.species.stars,
  };
  book.creel.push(record);
  book.today.push(record);
  const row = book.journal[record.speciesId] || { count: 0, bestKgH: 0 };
  row.count += 1;
  if (record.kgH > row.bestKgH) row.bestKgH = record.kgH;
  book.journal[record.speciesId] = row;
  return record;
}

export function creelTotals(book) {
  let kgH = 0;
  let value = 0;
  for (const fish of book.creel) {
    kgH += fish.kgH;
    value += fish.value;
  }
  return { count: book.creel.length, kgH, value };
}

export function dayTotals(book) {
  let kgH = 0;
  let gross = 0;
  let best = null;
  let mostValuable = null;
  const speciesSeen = new Set();
  for (const fish of book.today) {
    kgH += fish.kgH;
    gross += fish.value;
    speciesSeen.add(fish.speciesId);
    if (!best || fish.kgH > best.kgH || (fish.kgH === best.kgH && fish.value > best.value)) best = fish;
    if (!mostValuable || fish.value > mostValuable.value) mostValuable = fish;
  }
  return {
    count: book.today.length,
    kgH,
    gross,
    speciesFound: speciesSeen.size,
    best,
    mostValuable,
  };
}

export function journalSpeciesFound(book) {
  return Object.keys(book.journal).filter((id) => book.journal[id].count > 0).length;
}

export function startNewEvening(book) {
  book.creel = [];
  book.today = [];
  book.lostToday = 0;
}
