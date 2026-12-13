// The evening clock: four minutes of active fishing from 17:00 to 19:30.
// Shop and journal pause it; a cast released before closing may finish
// with the clock frozen at 19:30.

export const TICK_MS = 10;
export const EVENING_TICKS = 24000; // 240 active seconds
export const DAY_START_MIN = 17 * 60;
export const DAY_END_MIN = 19 * 60 + 30;

export const PHASES = [
  { id: 'golden', name: 'GOLDEN HOUR', fromTick: 0, toTick: 6400 },
  { id: 'sunset', name: 'SUNSET', fromTick: 6400, toTick: 12800 },
  { id: 'blue', name: 'BLUE HOUR', fromTick: 12800, toTick: 19200 },
  { id: 'night', name: 'LANTERN NIGHT', fromTick: 19200, toTick: 24000 },
];

export function phaseIndexAtTick(activeTicks) {
  for (let i = 0; i < PHASES.length; i++) {
    if (activeTicks >= PHASES[i].fromTick && activeTicks < PHASES[i].toTick) return i;
  }
  return PHASES.length - 1;
}

// 1 game minute = 1.6 active seconds.
export function clockMinutesAtTick(activeTicks) {
  return DAY_START_MIN + (activeTicks * TICK_MS) / 1600;
}

export function clockLabel(activeTicks) {
  const minutes = Math.min(DAY_END_MIN, Math.floor(clockMinutesAtTick(activeTicks)));
  const hh = Math.floor(minutes / 60);
  const mm = minutes % 60;
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

// Advance the evening by one tick unless time is paused in a panel.
// Past 19:30 the displayed clock stays at 19:30 while active ticks keep
// counting, so a cast released before closing can finish. Returns true
// on the tick closing time is reached.
export function advanceEveningClock(clock, paused) {
  if (paused) return false;
  clock.activeTicks += 1;
  clock.phaseIdx = phaseIndexAtTick(clock.activeTicks);
  if (!clock.closingReached && clock.activeTicks >= EVENING_TICKS) {
    clock.closingReached = true;
    return true;
  }
  return false;
}

export function isClosingTime(clock) {
  return clock.activeTicks >= EVENING_TICKS;
}

export function makeEveningClock() {
  return { activeTicks: 0, phaseIdx: 0, closingReached: false };
}

// Tide at the mangrove roots, by the clock: High, Low, High, Low, High.
export function tideAt(activeTicks) {
  const minutes = clockMinutesAtTick(activeTicks);
  if (minutes < 17 * 60 + 30) return { label: 'HIGH', metres: 1.6, snagBelow: 0.45 };
  if (minutes < 18 * 60) return { label: 'LOW', metres: 0.8, snagBelow: 0.8 };
  if (minutes < 18 * 60 + 30) return { label: 'HIGH', metres: 1.6, snagBelow: 0.45 };
  if (minutes < 19 * 60) return { label: 'LOW', metres: 0.8, snagBelow: 0.8 };
  return { label: 'HIGH', metres: 1.6, snagBelow: 0.45 };
}

// Wind runs a 32-second cycle of active time and is locked in when a
// charge begins, so the projected marker tells the truth.
export function windAt(activeTicks) {
  const cycleSec = (activeTicks * TICK_MS / 1000) % 32;
  if (cycleSec < 8) return 0;
  if (cycleSec < 16) return 0.16;
  if (cycleSec < 24) return 0;
  return -0.16;
}

export function windLabel(w) {
  if (w > 0) return 'TAILWIND';
  if (w < 0) return 'HEADWIND';
  return 'CALM';
}
