// Casting: hold to charge for up to 1200ms, release to throw.
// Distance follows the rod's range plus the wind locked in at charge start.

import { rodById } from './gear.js';
import { zoneOfDistance } from './habitat.js';
import { tideAt } from './dayClock.js';

export const FULL_CHARGE_MS = 1200;
export const FLIGHT_TICKS = 60; // 600ms in the air
export const MIN_DISTANCE = 0.25;

export function clampDistance(d, range) {
  return Math.max(MIN_DISTANCE, Math.min(range, d));
}

// d = clamp(0.25 + p * (R - 0.25 + w), 0.25, R), p = held/1200 clamped.
export function calculateCastLanding(heldMs, rodId, wind) {
  const rod = rodById(rodId);
  const p = Math.max(0, Math.min(1, heldMs / FULL_CHARGE_MS));
  const distance = clampDistance(MIN_DISTANCE + p * (rod.range - MIN_DISTANCE + wind), rod.range);
  return { distance, zoneId: zoneOfDistance(distance), power: p };
}

// The roots snag a cast that lands closer than the tide's threshold.
export function castSnags(spotId, distance, activeTicks) {
  if (spotId !== 'roots') return false;
  return distance < tideAt(activeTicks).snagBelow;
}

// Water geometry shared by casting, fish and line: distance 0.25 lands
// at x 380, distance 3.00 at x 1150; farther water sits higher.
export function waterXForDistance(distance) {
  return 380 + (distance - MIN_DISTANCE) * 280;
}

export function surfaceYForDistance(distance) {
  return 520 - distance * 55;
}

export function makeCastState() {
  return {
    phase: 'ready', // ready | charging | flying
    chargeTicks: 0,
    lockedWind: 0,
    distance: 0,
    zoneId: 'near',
    flightTicks: 0,
    fromX: 0, fromY: 0,
    x: 0, y: 0,
    landX: 0, landY: 0,
    snagged: false,
  };
}

export function beginCharge(cast, wind) {
  cast.phase = 'charging';
  cast.chargeTicks = 0;
  cast.lockedWind = wind;
}

export function chargeTick(cast) {
  if (cast.phase === 'charging') cast.chargeTicks += 1;
}

export function projectedLanding(cast, rodId) {
  return calculateCastLanding(cast.chargeTicks * 10, rodId, cast.lockedWind);
}

export function releaseCast(cast, rodId, rodTip) {
  const landing = calculateCastLanding(cast.chargeTicks * 10, rodId, cast.lockedWind);
  cast.distance = landing.distance;
  cast.zoneId = landing.zoneId;
  cast.landX = waterXForDistance(landing.distance);
  cast.landY = surfaceYForDistance(landing.distance);
  cast.fromX = rodTip.x;
  cast.fromY = rodTip.y;
  cast.x = rodTip.x;
  cast.y = rodTip.y;
  cast.flightTicks = 0;
  cast.phase = 'flying';
  return landing;
}

// Returns true on the tick the bobber splashes down.
export function flightTick(cast) {
  if (cast.phase !== 'flying') return false;
  cast.flightTicks += 1;
  const t = Math.min(1, cast.flightTicks / FLIGHT_TICKS);
  cast.x = cast.fromX + (cast.landX - cast.fromX) * t;
  cast.y = cast.fromY + (cast.landY - cast.fromY) * t - Math.sin(t * Math.PI) * 130;
  if (t >= 1) {
    cast.x = cast.landX;
    cast.y = cast.landY;
    return true;
  }
  return false;
}
