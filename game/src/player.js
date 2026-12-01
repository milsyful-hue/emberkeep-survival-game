// Wren, the firekeeper: movement, the action prompt ("E — Chop tree"),
// and the little helpers the HUD and the renderer ask about her.
import { PLAYER } from './config.js';
import { nearestResource, KIND_LABEL } from './gather.js';
import { canAfford, buildCampfire, buildShelter, eatFood, feedFire } from './build.js';
import { COSTS } from './config.js';

/** What the E key would do right now, for the context prompt. */
export function actionPrompt(state) {
  const resource = nearestResource(state);
  if (resource) return `E — ${KIND_LABEL[resource.kind]}`;
  return '';
}

/** The build menu line: what each build key does and whether Wren can afford it. */
export function buildMenu(state) {
  const fire = state.fire
    ? 'Campfire: built'
    : `1 — Campfire (${COSTS.campfire.wood} wood, ${COSTS.campfire.stone} stone)${canAfford(state, COSTS.campfire) ? ' ✓' : ''}`;
  const shelter = state.shelter
    ? 'Shelter: built'
    : `2 — Shelter (${COSTS.shelter.wood} wood, ${COSTS.shelter.fiber} fiber)${canAfford(state, COSTS.shelter) ? ' ✓' : ''}`;
  return { fire, shelter };
}

/** Handle one pressed key (called once per keydown, not per frame). */
export function handleKeyPress(state, key) {
  if (state.screen !== 'play') return;
  switch (key) {
    case 'e':
    case 'E':
      // The gather action starts on the next world step via input.act.
      break;
    case 'q':
    case 'Q':
      eatFood(state);
      break;
    case 'f':
    case 'F':
      feedFire(state);
      break;
    case '1':
      buildCampfire(state);
      break;
    case '2':
      buildShelter(state);
      break;
    default:
      break;
  }
}

/** Is Wren standing on dry land (inside the island, not the shore water)? */
export function onLand(state) {
  const p = state.player;
  return p.x > 60 && p.x < 1800 - 60 && p.y > 60 && p.y < 1350 - 60;
}

export { PLAYER };
