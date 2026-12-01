// The isle of Emberkeep: world generation (trees, rocks, bushes, the wrecked
// lantern-boat, the shore) and the per-frame step that ties the systems together:
// the clock, Hunger & Health, the Hearthflame, the Night Howlers and win/lose.
import { COUNTS, FIRE, HOWLERS, NEEDS, WORLD, YIELDS } from './config.js';
import { dawnReached, phaseAt } from './daynight.js';
import { createRng, range } from './random.js';
import { updateGatherAction } from './gather.js';
import { updateHowlers } from './howlers.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WIN = 'win';
export const SCREEN_OVER = 'over';

const SHORE = 90; // sand band around the island's edge
const SPAWN_CLEAR = 130; // keep resources away from Wren's starting clearing

/** A fresh world from a seed: resources, the wreck, and Wren at her clearing. */
export function createWorld(seed) {
  const rng = createRng(seed);
  const state = {
    seed,
    elapsed: 0,
    screen: SCREEN_TITLE,
    timeScale: 1,
    paused: false,
    health: 100,
    hunger: 100,
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0, mushroom: 0 },
    player: { x: WORLD.width / 2, y: WORLD.height / 2 + 60, vx: 0, vy: 0, facing: 1, moving: false, swing: 0 },
    action: null, // { kind, target, t, dur } while Wren chops or picks
    fire: null, // { x, y, flame } once a campfire is built
    shelter: null, // { x, y } once a shelter is built
    howlers: [],
    howlerTimer: 8,
    resources: [],
    message: '',
    messageT: 0,
    toast: '',
    toastT: 0,
    stats: { gathered: 0, built: 0, eaten: 0, fed: 0, nightsSurvived: 0 },
    wonAt: 0,
    shake: 0,
  };
  scatterResources(state, rng);
  return state;
}

function scatterResources(state, rng) {
  const cx = WORLD.width / 2;
  const cy = WORLD.height / 2 + 60;
  const place = (kind) => {
    for (let tries = 0; tries < 40; tries += 1) {
      const x = range(rng, SHORE + 30, WORLD.width - SHORE - 30);
      const y = range(rng, SHORE + 30, WORLD.height - SHORE - 30);
      if (Math.hypot(x - cx, y - cy) < SPAWN_CLEAR) continue;
      if (state.resources.some((r) => Math.hypot(r.x - x, r.y - y) < 46)) continue;
      return { kind, x, y, hits: 0, regrow: 0, sway: rng() * Math.PI * 2 };
    }
    return null;
  };
  const kinds = [];
  for (const [kind, count] of Object.entries(COUNTS)) {
    for (let i = 0; i < count; i += 1) kinds.push(kind);
  }
  for (const kind of kinds) {
    const resource = place(kind);
    if (resource) state.resources.push(resource);
  }
  // The wrecked lantern-boat on the western shore, where Wren washed up.
  state.wreck = { x: SHORE + 46, y: WORLD.height * 0.42, angle: 0.5 };
  // A few decorative pebbles and grass tufts, seeded so they never move.
  state.decor = [];
  for (let i = 0; i < 90; i += 1) {
    state.decor.push({
      x: range(rng, 20, WORLD.width - 20),
      y: range(rng, 20, WORLD.height - 20),
      kind: rng() < 0.5 ? 'tuft' : 'pebble',
      s: range(rng, 0.6, 1.4),
    });
  }
}

/** Reset a world to its fresh state, keeping the seed. */
export function resetWorld(state) {
  const fresh = createWorld(state.seed);
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, fresh);
}

/** Light radius of the campfire at its current Hearthflame strength. */
export function fireLightRadius(state) {
  if (!state.fire) return 0;
  return FIRE.lightBase + state.fire.flame * FIRE.lightPerFlame;
}

/** Is Wren close enough to the shelter to feel safe and warm? */
export function nearShelter(state) {
  return state.shelter !== null && Math.hypot(state.player.x - state.shelter.x, state.player.y - state.shelter.y) < 130;
}

/** One fixed step of the simulation. `input` is { moveX, moveY, act, eat, feed, build } booleans. */
export function worldStep(state, dt, input) {
  if (state.screen !== SCREEN_PLAY || state.paused) return;
  const scaled = dt * state.timeScale;
  state.elapsed += scaled;
  const phase = phaseAt(state.elapsed);

  // Hunger & Health: hunger always drains; empty hunger eats health.
  state.hunger = Math.max(0, state.hunger - NEEDS.hungerDrainPerSecond * scaled);
  if (state.hunger <= 0) {
    state.health = Math.max(0, state.health - NEEDS.starvingHealthPerSecond * scaled);
  }
  // A shelter warms Wren back up through the night.
  if (phase.name === 'NIGHT' && nearShelter(state)) {
    state.health = Math.min(100, state.health + NEEDS.shelterRegenPerSecond * scaled);
  }

  // Hearthflame: the campfire burns down unless Wren feeds it wood.
  if (state.fire) {
    state.fire.flame = Math.max(0, state.fire.flame - FIRE.decayPerSecond * scaled);
  }

  // Movement, gathering and building, driven by the player's input.
  movePlayer(state, scaled, input);
  updateGatherAction(state, scaled, input);

  // Night Howlers: they prowl the dark and close in when the fire dies.
  if (phase.name === 'NIGHT' || phase.name === 'DAWN') {
    updateHowlers(state, scaled);
  } else {
    state.howlers = [];
    state.howlerTimer = 8;
  }

  // Berries and mushrooms grow back after a while.
  for (const resource of state.resources) {
    if (resource.regrow > 0) {
      resource.regrow -= scaled;
      if (resource.regrow <= 0) {
        resource.hits = 0;
        resource.regrow = 0;
      }
    }
  }

  if (state.messageT > 0) state.messageT -= scaled;
  if (state.toastT > 0) state.toastT -= scaled;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - scaled * 3);

  if (state.health <= 0) {
    state.screen = SCREEN_OVER;
    return;
  }
  if (dawnReached(state.elapsed)) {
    state.screen = SCREEN_WIN;
    state.wonAt = state.elapsed;
    state.stats.nightsSurvived = 1;
    // Dawn breaks: the Howlers melt back into the trees.
    state.howlers = [];
  }
}

/** Walk Wren, clamped to the island, blocked by nothing but the shore. */
function movePlayer(state, dt, input) {
  const p = state.player;
  if (state.action) {
    p.moving = false;
    p.vx = 0;
    p.vy = 0;
    return;
  }
  const len = Math.hypot(input.moveX, input.moveY);
  if (len > 0.01) {
    const speed = 195;
    p.vx = (input.moveX / len) * speed;
    p.vy = (input.moveY / len) * speed;
    p.x = Math.max(46, Math.min(WORLD.width - 46, p.x + p.vx * dt));
    p.y = Math.max(46, Math.min(WORLD.height - 46, p.y + p.vy * dt));
    p.facing = input.moveX < -0.1 ? -1 : input.moveX > 0.1 ? 1 : p.facing;
    p.moving = true;
    p.swing += dt * 9;
  } else {
    p.vx = 0;
    p.vy = 0;
    p.moving = false;
  }
}

/** A short floating message above the HUD ("+2 Wood", "Shelter built!"). */
export function toast(state, text) {
  state.toast = text;
  state.toastT = 2.2;
}

/** The small objective line under the HUD. */
export function objectiveLine(state) {
  if (!state.fire) return 'Gather wood + stone — build a campfire before dark';
  if (!state.shelter) return 'Build a shelter (2) — it warms you through the night';
  if (state.fire.flame < 30) return 'Feed the fire (F) — the Howlers fear the light';
  return 'Survive until dawn — stay near the fire';
}

/** How many of each resource kind are still standing. */
export function resourceCount(state, kind) {
  return state.resources.filter((r) => r.kind === kind && r.hits < YIELDS[kind].hits).length;
}
