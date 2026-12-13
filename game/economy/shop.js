// The tackle shop's money rules: sell the creel, buy gear, mend the line.
// Wallet = start + sales - purchases; gear and journal persist evenings.

import { rodById, lureById, REPAIR_PRICE } from '../fishing/gear.js';
import { creelTotals } from '../fishing/catches.js';

export const STARTING_COINS = 20;

export function makeWallet() {
  return {
    coins: STARTING_COINS,
    ownedRods: ['bamboo'],
    ownedLures: ['shrimp'],
    rodId: 'bamboo',
    lureId: 'shrimp',
    lineBroken: false,
  };
}

// Sell everything in the creel. Selling an empty creel pays zero, so a
// double-sell can never mint coins.
export function sellCreel(wallet, book) {
  const totals = creelTotals(book);
  if (totals.count === 0) return 0;
  wallet.coins += totals.value;
  book.creel = [];
  return totals.value;
}

export function buyRod(wallet, rodId) {
  const rod = rodById(rodId);
  if (wallet.ownedRods.includes(rodId)) {
    wallet.rodId = rodId;
    return 'equipped';
  }
  if (wallet.coins < rod.price) return 'poor';
  wallet.coins -= rod.price;
  wallet.ownedRods.push(rodId);
  wallet.rodId = rodId;
  return 'bought';
}

export function buyLure(wallet, lureId) {
  const lure = lureById(lureId);
  if (wallet.ownedLures.includes(lureId)) {
    wallet.lureId = lureId;
    return 'equipped';
  }
  if (wallet.coins < lure.price) return 'poor';
  wallet.coins -= lure.price;
  wallet.ownedLures.push(lureId);
  wallet.lureId = lureId;
  return 'bought';
}

// Paid repair is instant; the free re-splice takes six active seconds
// and is always available, so a broken line can never soft-lock a
// penniless angler.
export function repairLine(wallet) {
  if (!wallet.lineBroken) return 'fine';
  if (wallet.coins < REPAIR_PRICE) return 'poor';
  wallet.coins -= REPAIR_PRICE;
  wallet.lineBroken = false;
  return 'repaired';
}

export function canAfford(wallet, price) {
  return wallet.coins >= price;
}
