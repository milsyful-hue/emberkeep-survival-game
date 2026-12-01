// Gather & Build, part one: working a resource. Press E near a tree, rock,
// berry bush, fiber plant or mushroom patch and Wren chops or picks it;
// each resource gives a few yields, then falls or needs time to regrow.
import { PLAYER, YIELDS } from './config.js';
import { toast } from './world.js';

export const KIND_LABEL = {
  tree: 'Chop tree',
  rock: 'Gather stone',
  bush: 'Pick berries',
  fiberPlant: 'Gather fiber',
  mushroomPatch: 'Pick mushrooms',
};

export const KIND_YIELD = {
  tree: 'wood',
  rock: 'stone',
  bush: 'berry',
  fiberPlant: 'fiber',
  mushroomPatch: 'mushroom',
};

/** The nearest workable resource within reach, or null. */
export function nearestResource(state) {
  const p = state.player;
  let best = null;
  let bestDist = Infinity;
  for (const resource of state.resources) {
    if (resource.hits >= YIELDS[resource.kind].hits) continue;
    const d = Math.hypot(resource.x - p.x, resource.y - p.y);
    if (d < PLAYER.gatherRange && d < bestDist) {
      best = resource;
      bestDist = d;
    }
  }
  return best;
}

/** Begin a chop/pick on the nearest resource when E is pressed. */
export function tryStartGather(state) {
  if (state.action) return;
  const resource = nearestResource(state);
  if (!resource) return;
  state.action = { kind: resource.kind, target: resource, t: 0, dur: PLAYER.actionSeconds };
}

/** Advance the in-progress chop/pick; on completion, pay out its yield. */
export function updateGatherAction(state, dt, input) {
  if (input.act) tryStartGather(state);
  const action = state.action;
  if (!action) return;
  action.t += dt;
  if (action.t < action.dur) return;
  const resource = action.target;
  const spec = YIELDS[action.kind];
  const item = KIND_YIELD[action.kind];
  state.inv[item] += spec[item] ?? spec.wood ?? 0;
  resource.hits += 1;
  state.stats.gathered += 1;
  const names = { wood: 'Wood', stone: 'Stone', berry: 'Berries', fiber: 'Fiber', mushroom: 'Mushrooms' };
  toast(state, `+${spec[item] ?? spec.wood ?? 0} ${names[item]}`);
  if (resource.hits >= spec.hits) {
    if (spec.regrowSeconds) {
      resource.regrow = spec.regrowSeconds;
    } else {
      // A felled tree or mined rock stays down; its stump is drawn by the renderer.
    }
  }
  state.action = null;
}
