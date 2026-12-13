// The evening ledger: what the day was worth, graded on gross coins.
// Purchases never reduce the grade — only the catch counts.

import { dayTotals } from '../fishing/catches.js';

export function gradeForGross(gross) {
  if (gross >= 300) return 'S';
  if (gross >= 220) return 'A';
  if (gross >= 140) return 'B';
  return 'C';
}

export function summarizeEvening(book) {
  const totals = dayTotals(book);
  return {
    fishCount: totals.count,
    totalKgH: totals.kgH,
    gross: totals.gross,
    speciesFound: totals.speciesFound,
    best: totals.best,
    mostValuable: totals.mostValuable,
    lost: book.lostToday,
    grade: gradeForGross(totals.gross),
  };
}
