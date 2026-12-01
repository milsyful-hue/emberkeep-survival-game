// Wren's Emberkeep — entry point. Wires input, the fixed-step simulation and
// the renderer together, and stages deterministic screenshot scenes from the
// URL: ?shot=day|night|gather|dawn&seed=N, plus ?fast=N to speed the clock
// (a playtest aid; the shipped game always runs in real time).
import { VIEW } from './config.js';
import { createWorld, resetWorld, worldStep, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';
import { drawGame } from './render.js';
import { attachInput, createInput, endFrame, moveVector } from './input.js';
import { handleKeyPress } from './player.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '20261201') || 20261201;
const shot = params.get('shot');
const fast = Number(params.get('fast') ?? '1') || 1;

const state = createWorld(seed);
const input = createInput();
attachInput(input, canvas);

if (shot) {
  // A staged screenshot: play the real rules forward, then freeze the frame.
  stageShot(shot, state);
  state.paused = true;
  drawGame(ctx, state, performance.now());
  window.WREN = { state, shot };
} else {
  state.timeScale = fast;
  window.WREN = { state, shot: null };
  let last = performance.now();
  let accumulator = 0;
  const STEP = 1 / 60;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    // Title screen: Enter / Space / click starts the game.
    if (state.screen === SCREEN_TITLE) {
      if (input.pressed.has('enter') || input.pressed.has(' ') || input.mouse.clicked) {
        state.screen = SCREEN_PLAY;
      }
    } else if (state.screen === SCREEN_OVER || state.screen === SCREEN_WIN) {
      if (input.pressed.has('r') || input.mouse.clicked) {
        resetWorld(state);
        state.screen = SCREEN_PLAY;
      }
    } else if (state.screen === SCREEN_PLAY) {
      // One-shot keys: E gathers, Q eats, F feeds, 1/2 build.
      for (const key of input.pressed) handleKeyPress(state, key);
      const mv = moveVector(input);
      while (accumulator >= STEP) {
        worldStep(state, STEP, {
          moveX: mv.x,
          moveY: mv.y,
          act: input.pressed.has('e'),
        });
        accumulator -= STEP;
      }
      // Mouse: clicking the build buttons in the bottom bar builds.
      if (input.mouse.clicked) {
        const my = input.mouse.clickedY;
        if (my > VIEW.height - 56) {
          if (input.mouse.clickedX < 420) handleKeyPress(state, '1');
          else if (input.mouse.clickedX < 760) handleKeyPress(state, '2');
        }
      }
    }
    drawGame(ctx, state, now);
    endFrame(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
