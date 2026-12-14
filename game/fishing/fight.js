// The fight: hold to reel, release to let it run.
// Tension is kept in integer hundredths. Stamina drains only inside the
// 35–70 sweet zone, and pauses 200ms after every reel-state change, so
// mashing the button tires nobody. Sustained extremes end it: at 92 or
// above for 500ms the line snaps; at 8 or below for 750ms the hook slips.

import { FIGHT_CLASSES } from './species.js';
import { waterXForDistance, surfaceYForDistance } from './casting.js';

export const TENSION_START = 5000;
export const SWEET_MIN = 3500;
export const SWEET_MAX = 7000;
export const SNAP_AT = 9200;
export const SNAP_TICKS = 50; // 500ms
export const SLIP_AT = 800;
export const SLIP_TICKS = 75; // 750ms
export const SETTLE_TICKS = 20; // 200ms drain interruption
export const MAX_FIGHT_TICKS = 4000; // 40s, then it escapes
export const CYCLE_MS = 2800;
export const WINDUP_START_MS = 1250;
export const RUN_START_MS = 1600;

export function makeFightState() {
  return {
    active: false,
    species: null,
    kgH: 0, cm: 0, value: 0,
    tension: TENSION_START,
    stamina: 0,
    staminaMax: 0,
    held: true,
    settleTicks: 0,
    snapTicks: 0,
    slipTicks: 0,
    ticks: 0,
    direction: 'right',
    cyclePhase: 'cruise', // cruise | windup | run
    baseX: 700,
    fishX: 700,
    fishY: 440,
    surfaceY: 440,
    breachTicks: -1, // -1 idle, 0..49 during the 500ms breach
    breached: false,
    result: '', // caught | snapped | slipped | escaped
    events: [],
    // How the hook was set, snapshotted from the bite for the HUD:
    // the false dips read, and the press timed inside the window.
    hookNibbles: 0,
    hookFeint: false,
    hookResponseMs: 0,
    hookWindowMs: 900,
    // Splashdown conditions behind this fish (see bites.js).
    splashSpotId: '',
    splashTideLabel: '',
    splashPhaseIdx: 0,
    splashZoneId: '',
    splashRodId: '',
    weightMinH: 0,
    weightMaxH: 0,
  };
}

export function beginFight(fight, bite, castDistance) {
  const cls = FIGHT_CLASSES[bite.species.fightClass];
  fight.active = true;
  fight.species = bite.species;
  fight.kgH = bite.kgH;
  fight.cm = bite.cm;
  fight.value = bite.value;
  fight.tension = TENSION_START;
  fight.staminaMax = cls.staminaTenths;
  fight.stamina = cls.staminaTenths;
  fight.held = true; // the hook press itself counts as the first hold
  fight.settleTicks = 0;
  fight.snapTicks = 0;
  fight.slipTicks = 0;
  fight.ticks = 0;
  fight.direction = 'right';
  fight.cyclePhase = 'cruise';
  fight.baseX = waterXForDistance(castDistance);
  fight.surfaceY = surfaceYForDistance(castDistance);
  fight.fishX = fight.baseX;
  fight.fishY = fight.surfaceY + 26;
  fight.breachTicks = -1;
  fight.breached = false;
  fight.result = '';
  fight.events = ['hooked'];
  fight.hookNibbles = bite.nibbles ? bite.nibbles.length : 0;
  fight.hookFeint = bite.species.temperament === 'Feint';
  fight.hookResponseMs = bite.hookResponseMs || 0;
  fight.hookWindowMs = bite.windowMs || 900;
  fight.splashSpotId = bite.splashSpotId || '';
  fight.splashTideLabel = bite.splashTideLabel || '';
  fight.splashPhaseIdx = bite.splashPhaseIdx || 0;
  fight.splashZoneId = bite.splashZoneId || '';
  fight.splashRodId = bite.splashRodId || '';
  fight.weightMinH = bite.weightMinH || bite.species.kgMinH;
  fight.weightMaxH = bite.weightMaxH || bite.species.kgMaxH;
  return fight;
}

export function inSweetZone(tension) {
  return tension >= SWEET_MIN && tension <= SWEET_MAX;
}

// One 10ms tick. held is the player's current reel input; direction
// draws come from the gameplay stream at each wind-up.
export function updateLineTension(fight, rng, held) {
  fight.events = [];
  if (!fight.active) return fight.events;
  const cls = FIGHT_CLASSES[fight.species.fightClass];
  const ms = fight.ticks * 10;
  const cycleMs = ms % CYCLE_MS;

  if (cycleMs === WINDUP_START_MS) {
    const draw = Math.floor(rng.nextFloat() * 3);
    fight.direction = ['left', 'right', 'deep'][draw];
    fight.events.push('windup');
  }
  fight.cyclePhase = cycleMs < WINDUP_START_MS ? 'cruise' : cycleMs < RUN_START_MS ? 'windup' : 'run';

  if (held !== fight.held) {
    fight.held = held;
    fight.settleTicks = SETTLE_TICKS;
  }

  const pull = fight.cyclePhase === 'run'
    ? (fight.direction === 'deep' ? cls.deepPull : cls.runPull)
    : 0;
  fight.tension += (fight.held ? 25 : -35) + pull;
  fight.tension = Math.max(0, Math.min(10000, fight.tension));

  if (fight.settleTicks > 0) {
    fight.settleTicks -= 1;
  } else if (inSweetZone(fight.tension)) {
    fight.stamina -= 1; // 10 stamina per second, in tenths per tick
  }

  // Fish position: runs carry it sideways, deep runs pull it down.
  const runProgress = fight.cyclePhase === 'run' ? (cycleMs - RUN_START_MS) / (CYCLE_MS - RUN_START_MS) : 0;
  let targetX = fight.baseX;
  let targetY = fight.surfaceY + 26;
  if (fight.cyclePhase === 'run') {
    if (fight.direction === 'right') targetX = fight.baseX + 260 * Math.sin(runProgress * Math.PI * 0.85);
    if (fight.direction === 'left') targetX = fight.baseX - 170 * Math.sin(runProgress * Math.PI * 0.85);
    if (fight.direction === 'deep') targetY = fight.surfaceY + 95;
  }
  if (fight.cyclePhase === 'windup') {
    // The tell: the fish leans toward its coming run.
    if (fight.direction === 'right') targetX = fight.baseX - 14;
    if (fight.direction === 'left') targetX = fight.baseX + 14;
    if (fight.direction === 'deep') targetY = fight.surfaceY + 44;
  }
  const follow = fight.cyclePhase === 'run' ? 0.2 : 0.12;
  fight.fishX += (targetX - fight.fishX) * follow;
  fight.fishY += (targetY - fight.fishY) * 0.12;

  // A Large or Trophy fish breaches on its first outward (rightward) run.
  const bigClass = fight.species.fightClass === 'Large' || fight.species.fightClass === 'Trophy';
  if (bigClass && !fight.breached && fight.cyclePhase === 'run' && fight.direction === 'right' && cycleMs === RUN_START_MS) {
    fight.breachTicks = 0;
    fight.breached = true;
    fight.events.push('breach');
  }
  if (fight.breachTicks >= 0) {
    fight.breachTicks += 1;
    if (fight.breachTicks === 50) {
      fight.breachTicks = -1;
      fight.events.push('splash');
    }
  }

  if (fight.tension >= SNAP_AT) {
    fight.snapTicks += 1;
    if (fight.snapTicks >= SNAP_TICKS) {
      fight.result = 'snapped';
      fight.active = false;
      fight.events.push('snapped');
      return fight.events;
    }
  } else {
    fight.snapTicks = 0;
  }

  if (fight.tension <= SLIP_AT) {
    fight.slipTicks += 1;
    if (fight.slipTicks >= SLIP_TICKS) {
      fight.result = 'slipped';
      fight.active = false;
      fight.events.push('slipped');
      return fight.events;
    }
  } else {
    fight.slipTicks = 0;
  }

  fight.ticks += 1;
  if (fight.stamina <= 0) {
    fight.result = 'caught';
    fight.active = false;
    fight.events.push('caught');
  } else if (fight.ticks >= MAX_FIGHT_TICKS) {
    fight.result = 'escaped';
    fight.active = false;
    fight.events.push('escaped');
  }
  return fight.events;
}

// The reference policy used by the showcase replay and oracle tests:
// inspect every 200ms, reel at 42 or below, release at 62 or above.
export function referencePolicyHeld(fight) {
  if (fight.ticks % 20 !== 0) return fight.held;
  if (fight.tension <= 4200) return true;
  if (fight.tension >= 6200) return false;
  return fight.held;
}

export function fightCommand(fight) {
  if (fight.tension >= 6200) return 'LET IT RUN';
  if (fight.tension <= 4200) return 'REEL!';
  return 'HOLD GREEN';
}

export function staminaPercent(fight) {
  if (!fight.staminaMax) return 0;
  return Math.max(0, (fight.stamina / fight.staminaMax) * 100);
}

// Breach geometry: 500ms total, apex 250ms in. Returns lift in px and
// body angle for the renderer; the mouth stays on the line throughout.
// The arc runs nose-up out of the water to nose-down re-entry, with an
// extra 12 degrees of head lift folded in at the apex, so at the top
// of the jump the head sits clearly above the tail.
export function breachPose(fight) {
  if (fight.breachTicks < 0) return null;
  const t = fight.breachTicks / 50;
  const arc = Math.sin(t * Math.PI);
  return {
    lift: arc * 64,
    angle: -0.65 + t * 1.3 - (12 * Math.PI / 180) * arc,
    t,
  };
}
