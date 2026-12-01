// Gather & Build, part two: spending resources. A campfire (wood + stone) is the
// heart of the Hearthflame system; a shelter (wood + fiber) warms Wren through
// the night. Q eats food, F feeds a log of wood to the fire.
import { COSTS, FIRE, NEEDS } from './config.js';
import { toast } from './world.js';

/** Can Wren afford `cost` with what is in her Satchel? */
export function canAfford(state, cost) {
  return Object.entries(cost).every(([item, n]) => state.inv[item] >= n);
}

function pay(state, cost) {
  for (const [item, n] of Object.entries(cost)) state.inv[item] -= n;
}

/** Build the campfire at Wren's feet (key 1). Returns true when built. */
export function buildCampfire(state) {
  if (state.fire) {
    toast(state, 'The campfire already burns');
    return false;
  }
  if (!canAfford(state, COSTS.campfire)) {
    toast(state, `Need ${COSTS.campfire.wood} wood + ${COSTS.campfire.stone} stone for a campfire`);
    return false;
  }
  pay(state, COSTS.campfire);
  state.fire = { x: state.player.x, y: state.player.y + 26, flame: FIRE.buildFlame };
  state.stats.built += 1;
  toast(state, 'Campfire built! The Hearthflame burns');
  return true;
}

/** Build the shelter at Wren's feet (key 2). Returns true when built. */
export function buildShelter(state) {
  if (state.shelter) {
    toast(state, 'The shelter already stands');
    return false;
  }
  if (!canAfford(state, COSTS.shelter)) {
    toast(state, `Need ${COSTS.shelter.wood} wood + ${COSTS.shelter.fiber} fiber for a shelter`);
    return false;
  }
  pay(state, COSTS.shelter);
  state.shelter = { x: state.player.x, y: state.player.y + 30 };
  state.stats.built += 1;
  toast(state, 'Shelter built! Warmth through the night');
  return true;
}

/** Feed one log of wood to the Hearthflame (key F). Returns true when fed. */
export function feedFire(state) {
  if (!state.fire) {
    toast(state, 'No campfire yet — build one first (1)');
    return false;
  }
  const p = state.player;
  if (Math.hypot(p.x - state.fire.x, p.y - state.fire.y) > FIRE.feedRange) {
    toast(state, 'Stand by the campfire to feed it (F)');
    return false;
  }
  if (state.inv.wood < 1) {
    toast(state, 'No wood left — chop a tree (E)');
    return false;
  }
  state.inv.wood -= 1;
  state.fire.flame = Math.min(FIRE.maxFlame, state.fire.flame + FIRE.feedWoodFlame);
  state.stats.fed += 1;
  toast(state, 'The Hearthflame roars back up!');
  return true;
}

/** Eat the best food in the Satchel (key Q): berries first, then mushrooms. */
export function eatFood(state) {
  if (state.inv.berry > 0) {
    state.inv.berry -= 1;
    state.hunger = Math.min(100, state.hunger + NEEDS.berryHunger);
    state.stats.eaten += 1;
    toast(state, `Ate berries (+${NEEDS.berryHunger} hunger)`);
    return true;
  }
  if (state.inv.mushroom > 0) {
    state.inv.mushroom -= 1;
    state.hunger = Math.min(100, state.hunger + NEEDS.mushroomHunger);
    state.health = Math.min(100, state.health + NEEDS.mushroomHealth);
    state.stats.eaten += 1;
    toast(state, `Ate mushrooms (+${NEEDS.mushroomHunger} hunger, +${NEEDS.mushroomHealth} health)`);
    return true;
  }
  toast(state, 'Nothing to eat — pick berries (E)');
  return false;
}
