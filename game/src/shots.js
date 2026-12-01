// Screenshot staging: each scene plays the real rules forward from a fresh
// world with a fixed seed, steered by a simple autopilot (walk to the nearest
// useful resource, chop it, build the campfire and shelter, eat when hungry,
// feed the fire and stand by it at night), so every frame is what a real game
// really looks like — and the same seed always gives the same frame.
import { COSTS, YIELDS } from './config.js';
import { phaseAt } from './daynight.js';
import { SCREEN_PLAY, SCREEN_WIN, worldStep } from './world.js';
import { nearestResource } from './gather.js';
import { buildCampfire, buildShelter, eatFood, feedFire } from './build.js';

const STEP_SECONDS = 1 / 30;

/** Seconds of simulated play each scene runs before its frame is taken. */
const SCENE_SECONDS = {
  day: 45, // mid-afternoon (17:15): campfire built, wood in the satchel
  night: 215, // deep night (01:45): fire lit, Howlers at the light's edge
  gather: 35, // mid-chop on a pine, build prompt on screen
  dawn: 305, // dawn victory, after a full night survived
};

/**
 * The autopilot's next move: returns { moveX, moveY, act, eat, feed, build }
 * booleans for one step, steering Wren toward the scene's goal.
 */
function autopilot(state) {
  const out = { moveX: 0, moveY: 0, act: false, eat: false, feed: false, build: null };
  const p = state.player;
  const phase = phaseAt(state.elapsed);

  if (state.hunger < 55 && (state.inv.berry > 0 || state.inv.mushroom > 0)) out.eat = true;

  const walkTo = (x, y) => {
    const dx = x - p.x;
    const dy = y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) return true;
    out.moveX = dx / d;
    out.moveY = dy / d;
    return false;
  };
  const nearestKind = (kind) => {
    let best = null;
    let bestD = Infinity;
    for (const r of state.resources) {
      if (r.kind !== kind || r.hits >= YIELDS[kind].hits) continue;
      const d = Math.hypot(r.x - p.x, r.y - p.y);
      if (d < bestD) {
        best = r;
        bestD = d;
      }
    }
    return best;
  };
  const gatherKind = (kind) => {
    const target = nearestKind(kind);
    if (!target) return false;
    if (walkTo(target.x, target.y)) out.act = true;
    return false;
  };

  // Night: stay by the fire, keep it fed, eat when hungry.
  if (phase.name === 'NIGHT' || phase.name === 'DAWN') {
    if (state.fire) {
      if (state.fire.flame < 70 && state.inv.wood > 0) {
        if (walkTo(state.fire.x, state.fire.y)) out.feed = true;
        return out;
      }
      walkTo(state.fire.x + 75, state.fire.y - 10);
      return out;
    }
  }

  // Day: the build order — wood, stone, campfire, berries, fiber, shelter, more wood.
  // And keep the Hearthflame fed whenever it burns low and wood is to spare.
  if (state.fire && state.fire.flame < 55 && state.inv.wood > 2) {
    if (walkTo(state.fire.x, state.fire.y)) out.feed = true;
    return out;
  }
  if (!state.fire) {
    if (state.inv.wood < COSTS.campfire.wood) {
      gatherKind('tree');
      return out;
    }
    if (state.inv.stone < COSTS.campfire.stone) {
      gatherKind('rock');
      return out;
    }
    out.build = 'campfire';
    return out;
  }
  if (state.inv.berry < 4) {
    gatherKind('bush');
    return out;
  }
  if (!state.shelter) {
    if (state.inv.wood < COSTS.shelter.wood) {
      gatherKind('tree');
      return out;
    }
    if (state.inv.fiber < COSTS.shelter.fiber) {
      gatherKind('fiberPlant');
      return out;
    }
    out.build = 'shelter';
    return out;
  }
  if (state.inv.wood < 10) {
    gatherKind('tree');
    return out;
  }
  if (state.inv.berry < 6) {
    gatherKind('bush');
    return out;
  }
  // Idle by the fire, ready for the night.
  walkTo(state.fire.x + 75, state.fire.y - 10);
  return out;
}

/** Apply the autopilot's one-shot choices (eat / feed / build) before the step. */
function applyAutopilotInput(state, input) {
  if (input.eat) eatFood(state);
  if (input.feed) feedFire(state);
  if (input.build === 'campfire') buildCampfire(state);
  if (input.build === 'shelter') buildShelter(state);
}

/** Run the simulation forward `seconds` with the autopilot at the wheel. */
function playForward(state, seconds) {
  const steps = Math.round(seconds / STEP_SECONDS);
  for (let i = 0; i < steps; i += 1) {
    if (state.screen !== SCREEN_PLAY) break;
    const input = autopilot(state);
    applyAutopilotInput(state, input);
    worldStep(state, STEP_SECONDS, input);
  }
}

/**
 * Set `state` to the named scene (day, night, gather or dawn) and return the
 * screen to draw over it. Any other name stages the day scene.
 */
export function stageShot(name, state) {
  state.screen = SCREEN_PLAY;
  const seconds = SCENE_SECONDS[name] ?? SCENE_SECONDS.day;
  if (name === 'gather') {
    // Mid-chop: walk to a tree and start the swing, so the frame catches
    // Wren working with the build prompt on screen.
    playForward(state, seconds);
    // The nearest fresh tree; if the autopilot already felled the close
    // ones, regrow the nearest pine so there is always one to chop.
    let tree = nearestResource(state);
    if (!tree || tree.kind !== 'tree') {
      let best = null;
      let bestD = Infinity;
      for (const r of state.resources) {
        if (r.kind !== 'tree') continue;
        const d = Math.hypot(r.x - state.player.x, r.y - state.player.y);
        if (d < bestD) {
          best = r;
          bestD = d;
        }
      }
      tree = best;
      if (tree) {
        tree.hits = 0;
        tree.regrow = 0;
      }
    }
    if (tree) {
      state.player.x = tree.x + 40;
      state.player.y = tree.y + 10;
      state.action = { kind: 'tree', target: tree, t: 0.3, dur: 0.55 };
    }
    return SCREEN_PLAY;
  }
  playForward(state, seconds);
  if (name === 'night' && state.howlers.length === 0) {
    // Make sure the night frame always has its threat on screen.
    state.howlerTimer = 0;
    playForward(state, 30);
  }
  return state.screen === SCREEN_WIN ? SCREEN_WIN : SCREEN_PLAY;
}

export { STEP_SECONDS };
