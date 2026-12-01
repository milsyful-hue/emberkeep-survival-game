// Emberkeep tuning: every number that shapes the survival loop lives here,
// so the day/night rhythm, hunger pressure and fire economy can be tuned in one place.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 1800, height: 1350 };

export const PLAYER = {
  speed: 195, // px per second
  radius: 15,
  gatherRange: 62, // how close Wren must stand to work a resource
  actionSeconds: 0.55, // one chop / pick takes this long
};

export const CLOCK = {
  startHour: 15, // Wren wrecks at 3pm; dawn breaks at 6am
  dawnHour: 6,
  secondsPerHour: 20, // 15 game-hours = 300 real seconds to survive
  dayEndHour: 18,
  duskEndHour: 19,
  dawnStartHour: 5,
};

/** Game-hour at which each phase of the Dawn/Dusk Cycle begins. */
export const PHASES = [
  { name: 'DAY', from: 15, to: 18, light: 1.0, label: 'Day — gather while the sun is up' },
  { name: 'DUSK', from: 18, to: 19, light: 0.55, label: 'Dusk — night is coming, get to the fire' },
  { name: 'NIGHT', from: 19, to: 5, light: 0.14, label: 'Night — the Howlers are out' },
  { name: 'DAWN', from: 5, to: 6, light: 0.75, label: 'Dawn — hold on, morning is near' },
];

export const NEEDS = {
  hungerDrainPerSecond: 0.28, // 100 hunger lasts ~6 minutes without food
  starvingHealthPerSecond: 3,
  berryHunger: 30,
  mushroomHunger: 20,
  mushroomHealth: 8,
  shelterRegenPerSecond: 1.6, // standing by the shelter at night
};

export const FIRE = {
  buildFlame: 60, // a fresh campfire starts burning at 60
  maxFlame: 100,
  decayPerSecond: 1.05,
  feedWoodFlame: 30, // one log of wood feeds this much Hearthflame
  feedRange: 90, // Wren must be this close to feed the fire
  lightBase: 95, // light radius at flame 0
  lightPerFlame: 1.7, // extra light radius per point of flame
  howlerRepelFlame: 15, // below this the light no longer holds Howlers back
};

export const COSTS = {
  campfire: { wood: 5, stone: 3 },
  shelter: { wood: 8, fiber: 4 },
};

export const YIELDS = {
  tree: { wood: 2, hits: 3 }, // a pine gives 2 wood per chop, 3 chops, then falls
  rock: { stone: 2, hits: 3 },
  bush: { berry: 2, hits: 2, regrowSeconds: 45 },
  fiberPlant: { fiber: 2, hits: 2, regrowSeconds: 40 },
  mushroomPatch: { mushroom: 1, hits: 1, regrowSeconds: 60 },
};

export const HOWLERS = {
  maxPack: 4,
  spawnEverySeconds: 26,
  speed: 78,
  circleDistance: 46, // how close they dare come to the firelight's edge
  attackRange: 34,
  attackDamage: 10,
  attackCooldownSeconds: 1.4,
  spawnMargin: 60, // spawn just off the visible world edge
};

/** How many of each resource the isle grows. */
export const COUNTS = { tree: 26, rock: 12, bush: 14, fiberPlant: 12, mushroomPatch: 10 };
