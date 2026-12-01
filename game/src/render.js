// The renderer: draws the isle (grass, shore, sea, trees, rocks, bushes, the
// wrecked lantern-boat), Wren, the campfire and shelter, the Night Howlers,
// the day/night light, and the HUD — health, hunger, Hearthflame, the Satchel,
// the clock and the objective — plus the title, dawn-victory and game-over screens.
import { VIEW, WORLD, YIELDS } from './config.js';
import { clockLabel, lightAt, phaseAt, secondsToDawn } from './daynight.js';
import { fireLightRadius, nearShelter, objectiveLine, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './world.js';
import { actionPrompt, buildMenu } from './player.js';

const BAR_W = 150;
const BAR_H = 13;

/** Camera: follows Wren, clamped so it never shows past the island's edge. */
export function cameraFor(state) {
  const p = state.player;
  const x = Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2));
  const y = Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2));
  return { x, y };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draw one frame. `now` is a wall-clock time used only for flame flicker. */
export function drawGame(ctx, state, now) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  if (state.screen === SCREEN_TITLE) {
    drawTitle(ctx, state);
    return;
  }
  const cam = cameraFor(state);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 10, (Math.random() - 0.5) * state.shake * 10);
  }
  drawWorld(ctx, state, cam, now);
  drawHowlers(ctx, state, cam, now);
  drawPlayer(ctx, state, cam, now);
  ctx.restore();
  drawNightOverlay(ctx, state, cam, now);
  drawHUD(ctx, state);
  if (state.screen === SCREEN_WIN) drawWin(ctx, state);
  if (state.screen === SCREEN_OVER) drawOver(ctx, state);
}

function drawWorld(ctx, state, cam, now) {
  // Sea around the island.
  ctx.fillStyle = '#2b6d8f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#35809f';
  for (let i = 0; i < 24; i += 1) {
    const wx = ((i * 317) % WORLD.width) - cam.x;
    const wy = ((i * 211) % WORLD.height) - cam.y;
    const wobble = Math.sin(now / 900 + i) * 4;
    ctx.beginPath();
    ctx.ellipse(wx, wy + wobble, 46, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The island itself: sand shore, then grass.
  const ix = -cam.x;
  const iy = -cam.y;
  ctx.fillStyle = '#d9c184';
  roundRect(ctx, ix + 30, iy + 30, WORLD.width - 60, WORLD.height - 60, 90);
  ctx.fill();
  ctx.fillStyle = '#7fae5a';
  roundRect(ctx, ix + 90, iy + 90, WORLD.width - 180, WORLD.height - 180, 70);
  ctx.fill();
  // Grass texture: darker patches and tufts.
  ctx.fillStyle = '#74a24f';
  for (const d of state.decor) {
    if (d.kind !== 'tuft') continue;
    const x = d.x - cam.x;
    const y = d.y - cam.y;
    if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
    ctx.strokeStyle = '#5d8f3e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 4 * d.s, y);
    ctx.lineTo(x - 5 * d.s, y - 7 * d.s);
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 8 * d.s);
    ctx.moveTo(x + 4 * d.s, y);
    ctx.lineTo(x + 5 * d.s, y - 7 * d.s);
    ctx.stroke();
  }
  for (const d of state.decor) {
    if (d.kind !== 'pebble') continue;
    const x = d.x - cam.x;
    const y = d.y - cam.y;
    if (x < -20 || x > VIEW.width + 20 || y < -20 || y > VIEW.height + 20) continue;
    ctx.fillStyle = '#9aa38f';
    ctx.beginPath();
    ctx.ellipse(x, y, 4 * d.s, 3 * d.s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawWreck(ctx, state, cam);
  drawShelter(ctx, state, cam);
  drawFire(ctx, state, cam, now);
  drawResources(ctx, state, cam, now);
}

function drawWreck(ctx, state, cam) {
  const w = state.wreck;
  const x = w.x - cam.x;
  const y = w.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(w.angle);
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.moveTo(-58, -12);
  ctx.quadraticCurveTo(0, -26, 58, -12);
  ctx.quadraticCurveTo(40, 16, 0, 18);
  ctx.quadraticCurveTo(-40, 16, -58, -12);
  ctx.fill();
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(-52, -14, 104, 6);
  ctx.fillStyle = '#3f2d1c';
  ctx.fillRect(-8, -52, 5, 42);
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(-5, -56, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f6d47c';
  ctx.beginPath();
  ctx.arc(-5, -56, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(20, 26, 32, 0.75)';
  ctx.font = 'italic 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('the wrecked lantern-boat', x, y + 44);
}

function drawShelter(ctx, state, cam) {
  if (!state.shelter) return;
  const x = state.shelter.x - cam.x;
  const y = state.shelter.y - cam.y;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 52, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b5763f';
  ctx.beginPath();
  ctx.moveTo(x - 46, y + 14);
  ctx.lineTo(x, y - 42);
  ctx.lineTo(x + 46, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8f5a2c';
  ctx.beginPath();
  ctx.moveTo(x - 46, y + 14);
  ctx.lineTo(x, y - 42);
  ctx.lineTo(x + 10, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c2118';
  ctx.beginPath();
  ctx.moveTo(x - 14, y + 14);
  ctx.lineTo(x, y - 12);
  ctx.lineTo(x + 14, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(x, y - 50, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 26, 32, 0.8)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHELTER — warmth through the night', x, y + 34);
}

function drawFire(ctx, state, cam, now) {
  if (!state.fire) return;
  const x = state.fire.x - cam.x;
  const y = state.fire.y - cam.y;
  const flicker = 1 + Math.sin(now / 130) * 0.08 + Math.sin(now / 57) * 0.05;
  const flame = state.fire.flame;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 12, 40, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stone ring.
  ctx.fillStyle = '#8d8d84';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * 30, y + Math.sin(a) * 12, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs.
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 18, y + 6);
  ctx.lineTo(x + 18, y - 4);
  ctx.moveTo(x + 18, y + 6);
  ctx.lineTo(x - 18, y - 4);
  ctx.stroke();
  if (flame > 2) {
    const h = 12 + flame * 0.34 * flicker;
    ctx.fillStyle = '#e8590c';
    ctx.beginPath();
    ctx.moveTo(x - 13, y);
    ctx.quadraticCurveTo(x - 10, y - h, x, y - h * 1.25);
    ctx.quadraticCurveTo(x + 10, y - h, x + 13, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.moveTo(x - 7, y);
    ctx.quadraticCurveTo(x - 5, y - h * 0.55, x, y - h * 0.7);
    ctx.quadraticCurveTo(x + 5, y - h * 0.55, x + 7, y);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#9a9a92';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('the fire has died — feed it wood (F)', x, y - 22);
  }
  ctx.fillStyle = 'rgba(20, 26, 32, 0.8)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`CAMPFIRE — Hearthflame ${Math.round(flame)}`, x, y + 34);
}

function drawResources(ctx, state, cam, now) {
  for (const r of state.resources) {
    const x = r.x - cam.x;
    const y = r.y - cam.y;
    if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) continue;
    const spent = r.hits >= YIELDS[r.kind].hits;
    if (r.kind === 'tree') {
      const sway = Math.sin(now / 800 + r.sway) * 2;
      if (spent) {
        ctx.fillStyle = '#6b4a2f';
        ctx.beginPath();
        ctx.ellipse(x, y, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 4, y - 6, 8, 26);
      ctx.fillStyle = '#2f7a3d';
      ctx.beginPath();
      ctx.moveTo(x + sway - 26, y - 4);
      ctx.lineTo(x + sway, y - 58);
      ctx.lineTo(x + sway + 26, y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3d9a4c';
      ctx.beginPath();
      ctx.moveTo(x + sway - 19, y - 22);
      ctx.lineTo(x + sway, y - 66);
      ctx.lineTo(x + sway + 19, y - 22);
      ctx.closePath();
      ctx.fill();
      if (r.hits > 0) {
        ctx.fillStyle = '#e8b64c';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${YIELDS.tree.hits - r.hits} chops left`, x, y - 74);
      }
    } else if (r.kind === 'rock') {
      if (spent) continue;
      ctx.fillStyle = '#7d838c';
      ctx.beginPath();
      ctx.moveTo(x - 20, y + 8);
      ctx.lineTo(x - 14, y - 16);
      ctx.lineTo(x + 6, y - 22);
      ctx.lineTo(x + 20, y + 2);
      ctx.lineTo(x + 12, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#9aa0a8';
      ctx.beginPath();
      ctx.moveTo(x - 14, y - 16);
      ctx.lineTo(x + 6, y - 22);
      ctx.lineTo(x + 12, y - 6);
      ctx.lineTo(x - 4, y - 4);
      ctx.closePath();
      ctx.fill();
    } else if (r.kind === 'bush') {
      ctx.fillStyle = '#3d7a33';
      ctx.beginPath();
      ctx.arc(x - 10, y, 13, 0, Math.PI * 2);
      ctx.arc(x + 10, y, 13, 0, Math.PI * 2);
      ctx.arc(x, y - 10, 14, 0, Math.PI * 2);
      ctx.fill();
      if (!spent) {
        ctx.fillStyle = '#e03131';
        for (const [bx, by] of [[-12, -4], [4, -12], [12, 2], [-2, 6]]) {
          ctx.beginPath();
          ctx.arc(x + bx, y + by, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (r.kind === 'fiberPlant') {
      if (spent) continue;
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 3;
      for (const off of [-12, -4, 4, 12]) {
        ctx.beginPath();
        ctx.moveTo(x + off, y + 8);
        ctx.quadraticCurveTo(x + off + 3, y - 12, x + off + 8, y - 20);
        ctx.stroke();
      }
    } else if (r.kind === 'mushroomPatch') {
      if (spent) continue;
      for (const [mx, my, s] of [[-8, 4, 1], [6, 8, 0.8], [0, -6, 0.9]]) {
        ctx.fillStyle = '#f1f3f5';
        ctx.fillRect(x + mx - 1.5 * s, y + my, 3 * s, 8 * s);
        ctx.fillStyle = '#c92a2a';
        ctx.beginPath();
        ctx.arc(x + mx, y + my, 7 * s, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x + mx - 2, y + my - 3, 1.4, 0, Math.PI * 2);
        ctx.arc(x + mx + 3, y + my - 2, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawHowlers(ctx, state, cam, now) {
  for (const h of state.howlers) {
    const x = h.x - cam.x;
    const y = h.y - cam.y;
    const bob = Math.sin(now / 200 + h.phase) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Body, head, ears, tail — a grey wolf, low and prowling.
    ctx.fillStyle = '#5c6470';
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    const dir = state.player.x - h.x >= 0 ? 1 : -1;
    ctx.beginPath();
    ctx.arc(x + dir * 22, y - 6 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + dir * 16, y - 14 + bob);
    ctx.lineTo(x + dir * 20, y - 24 + bob);
    ctx.lineTo(x + dir * 24, y - 13 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - dir * 22, y + bob);
    ctx.quadraticCurveTo(x - dir * 34, y - 8 + bob, x - dir * 30, y - 16 + bob);
    ctx.lineTo(x - dir * 26, y - 6 + bob);
    ctx.closePath();
    ctx.fill();
    // Eyes glow in the dark.
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(x + dir * 25, y - 8 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (h.bite > 0) {
      ctx.fillStyle = '#e03131';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SNAP!', x, y - 30 + bob);
    }
  }
  if (state.howlers.length > 0) {
    const text = '🐺 Night Howlers circle the firelight…';
    ctx.font = 'bold 13px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 24;
    ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
    roundRect(ctx, VIEW.width / 2 - w / 2, 92, w, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW.width / 2, 110);
  }
}

function drawPlayer(ctx, state, cam, now) {
  const p = state.player;
  const x = p.x - cam.x;
  const y = p.y - cam.y;
  const bob = p.moving ? Math.sin(p.swing) * 2 : Math.sin(now / 500) * 1;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wren: orange firekeeper's cloak, a hood, and her lantern.
  ctx.fillStyle = '#e8590c';
  ctx.beginPath();
  ctx.moveTo(x - 13, y + 14);
  ctx.quadraticCurveTo(x - 15, y - 8, x, y - 12);
  ctx.quadraticCurveTo(x + 15, y - 8, x + 13, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f76707';
  ctx.beginPath();
  ctx.arc(x, y - 14, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd8a8';
  ctx.beginPath();
  ctx.arc(x + p.facing * 3, y - 13, 5.5, 0, Math.PI * 2);
  ctx.fill();
  // Lantern swinging in her hand.
  const lampX = x + p.facing * 16;
  const lampY = y + 2 + Math.sin(now / 300) * 2;
  ctx.strokeStyle = '#3f2d1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + p.facing * 10, y + 2);
  ctx.lineTo(lampX, lampY);
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(lampX, lampY + 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3bf';
  ctx.beginPath();
  ctx.arc(lampX, lampY + 4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  // Action progress ring while chopping or picking.
  if (state.action) {
    const t = state.action.t / state.action.dur;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y - 26, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(x, y - 26, 12, -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
    ctx.stroke();
  }
  // Name tag.
  ctx.fillStyle = 'rgba(20, 26, 32, 0.8)';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WREN', x, y - 34);
}

function drawNightOverlay(ctx, state, cam, now) {
  const light = lightAt(state.elapsed);
  if (light > 0.96) return;
  const darkness = 1 - light;
  // The dark is painted on an offscreen canvas first: punching the light
  // holes straight into the main canvas would erase the world beneath them.
  if (!drawNightOverlay.offscreen) {
    drawNightOverlay.offscreen = document.createElement('canvas');
    drawNightOverlay.offscreen.width = VIEW.width;
    drawNightOverlay.offscreen.height = VIEW.height;
  }
  const off = drawNightOverlay.offscreen;
  const octx = off.getContext('2d');
  octx.clearRect(0, 0, VIEW.width, VIEW.height);
  octx.fillStyle = `rgba(8, 12, 34, ${(darkness * 0.82).toFixed(3)})`;
  octx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Cut holes of warm light: Wren's lantern and the campfire.
  octx.globalCompositeOperation = 'destination-out';
  const lantern = { x: state.player.x - cam.x + state.player.facing * 16, y: state.player.y - cam.y + 6 };
  const lg = octx.createRadialGradient(lantern.x, lantern.y, 10, lantern.x, lantern.y, 130);
  lg.addColorStop(0, 'rgba(0,0,0,0.95)');
  lg.addColorStop(1, 'rgba(0,0,0,0)');
  octx.fillStyle = lg;
  octx.fillRect(lantern.x - 140, lantern.y - 140, 280, 280);
  if (state.fire && state.fire.flame > 2) {
    const fx = state.fire.x - cam.x;
    const fy = state.fire.y - cam.y;
    const r = fireLightRadius(state) * 0.9;
    const fg = octx.createRadialGradient(fx, fy, 20, fx, fy, r);
    fg.addColorStop(0, 'rgba(0,0,0,0.98)');
    fg.addColorStop(0.7, 'rgba(0,0,0,0.75)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = fg;
    octx.fillRect(fx - r, fy - r, r * 2, r * 2);
  }
  octx.globalCompositeOperation = 'source-over';
  ctx.drawImage(off, 0, 0);
  // A warm glow spilling from the campfire, so the light reads as firelight.
  if (state.fire && state.fire.flame > 2) {
    const fx = state.fire.x - cam.x;
    const fy = state.fire.y - cam.y;
    const r = fireLightRadius(state) * 0.9;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(fx, fy, 10, fx, fy, r);
    glow.addColorStop(0, 'rgba(255, 140, 40, 0.20)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(fx - r, fy - r, r * 2, r * 2);
    ctx.restore();
  }
  // Stars at night.
  const phase = phaseAt(state.elapsed);
  if (phase.name === 'NIGHT') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 40; i += 1) {
      const sx = (i * 173 + 41) % VIEW.width;
      const sy = (i * 97 + 13) % 170;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(now / 700 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    roundRect(ctx, x + 2, y + 2, Math.max(6, (w - 4) * frac), h - 4, 4);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h - 3.5);
}

function drawHUD(ctx, state) {
  const phase = phaseAt(state.elapsed);
  // Top bar.
  ctx.fillStyle = 'rgba(16, 20, 28, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, 76);
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🔥 WREN’S EMBERKEEP', 16, 24);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`${phase.name === 'DAY' ? '☀️' : phase.name === 'NIGHT' ? '🌙' : phase.name === 'DUSK' ? '🌇' : '🌅'} ${phase.name}  ·  ${clockLabel(state.elapsed)}`, 16, 48);
  ctx.fillStyle = '#ffd43b';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Dawn in ${Math.ceil(secondsToDawn(state.elapsed))}s — ${objectiveLine(state)}`, 16, 68);
  // Health + hunger bars.
  bar(ctx, 560, 12, BAR_W, BAR_H, state.health / 100, state.health > 30 ? '#51cf66' : '#e03131', `❤ HEALTH ${Math.round(state.health)}`);
  bar(ctx, 560, 32, BAR_W, BAR_H, state.hunger / 100, '#ffa94d', `🍖 HUNGER ${Math.round(state.hunger)}`);
  // Hearthflame meter.
  const flameFrac = state.fire ? state.fire.flame / 100 : 0;
  bar(ctx, 560, 52, BAR_W, BAR_H, flameFrac, state.fire ? '#ff922b' : '#868e96', state.fire ? `🔥 HEARTHFLAME ${Math.round(state.fire.flame)}` : '🔥 NO CAMPFIRE YET');
  // Satchel inventory.
  ctx.fillStyle = 'rgba(16, 20, 28, 0.78)';
  roundRect(ctx, 740, 8, 524, 60, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🎒 SATCHEL', 752, 26);
  const items = [
    ['🪵 Wood', state.inv.wood],
    ['🪨 Stone', state.inv.stone],
    ['🫐 Berries', state.inv.berry],
    ['🌾 Fiber', state.inv.fiber],
    ['🍄 Mushrooms', state.inv.mushroom],
  ];
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#fff';
  items.forEach(([label, n], i) => {
    ctx.fillText(`${label} ${n}`, 752 + i * 102, 50);
  });
  // Context prompt + build menu (bottom bar).
  ctx.fillStyle = 'rgba(16, 20, 28, 0.78)';
  ctx.fillRect(0, VIEW.height - 56, VIEW.width, 56);
  const prompt = actionPrompt(state);
  const menu = buildMenu(state);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(prompt ? `${prompt}    ·    ` : '', 16, VIEW.height - 32);
  ctx.fillStyle = '#ffd43b';
  ctx.fillText(`${menu.fire}    ·    ${menu.shelter}`, 16 + (prompt ? ctx.measureText(prompt + '    ·    ').width : 0), VIEW.height - 32);
  ctx.fillStyle = '#adb5bd';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('WASD move · E gather · Q eat · F feed fire · 1 campfire · 2 shelter', 16, VIEW.height - 12);
  // Toast message.
  if (state.toastT > 0 && state.toast) {
    ctx.fillStyle = 'rgba(16, 20, 28, 0.85)';
    const w = ctx.measureText(state.toast).width + 28;
    roundRect(ctx, VIEW.width / 2 - w / 2, 84, w, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.toast, VIEW.width / 2, 104);
  }
  // Low-health / low-hunger warnings.
  if (state.hunger <= 0) {
    ctx.fillStyle = '#e03131';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ STARVING — health is draining! Eat berries (Q)', VIEW.width / 2, 140);
  }
  if (state.fire && state.fire.flame < 25 && phase.name === 'NIGHT') {
    ctx.fillStyle = '#ff922b';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ THE FIRE IS DYING — feed it wood (F) or the Howlers will close in!', VIEW.width / 2, 162);
  }
}

function panel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(10, 14, 22, 0.88)';
  roundRect(ctx, 190, 90, 900, 540, 18);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  roundRect(ctx, 190, 90, 900, 540, 18);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, VIEW.width / 2, 150);
  ctx.fillStyle = '#fff';
  ctx.font = '16px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, 196 + i * 30);
  });
}

function drawTitle(ctx, state) {
  // A warm dusk backdrop behind the title panel.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#2b3a67');
  g.addColorStop(0.55, '#c96f2e');
  g.addColorStop(1, '#1d2b1f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.arc(1020, 130, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f7a3d';
  for (let i = 0; i < 14; i += 1) {
    const x = 40 + i * 90;
    const h = 90 + ((i * 53) % 70);
    ctx.beginPath();
    ctx.moveTo(x - 34, 720);
    ctx.lineTo(x, 720 - h);
    ctx.lineTo(x + 34, 720);
    ctx.closePath();
    ctx.fill();
  }
  panel(ctx, '🔥 WREN’S EMBERKEEP', [
    'Wren, a young firekeeper, wrecked her lantern-boat on a wild isle.',
    'Night is coming — and the Hollow Night is full of Howlers.',
    'Gather, build, keep the fire alive… and survive until dawn.',
    '',
    '☀️ DAWN/DUSK CYCLE — day to gather, night to fear  ·  🍖 HUNGER & HEALTH — eat or starve',
    '🎒 SATCHEL — wood, stone, berries, fiber  ·  🪓 GATHER & BUILD — campfire + shelter',
    '🐺 NIGHT HOWLERS — wolves at the firelight’s edge  ·  🔥 HEARTHFLAME — feed the fire, live',
    '',
    'WASD / arrows — move      E — gather      Q — eat      F — feed the fire',
    '1 — build campfire      2 — build shelter      Click or press Enter to begin',
    '',
    'Survive until dawn. Keep the flame alive.',
  ], '#ffd43b');
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('— click or press ENTER to play —', VIEW.width / 2, 640);
}

function drawWin(ctx, state) {
  panel(ctx, '🌅 DAWN BREAKS — WREN SURVIVED!', [
    'The Hollow Night is over. The first sun of morning touches the isle,',
    'the Howlers melt back into the trees, and the Hearthflame still burns.',
    '',
    `Wren gathered ${state.stats.gathered} times, built ${state.stats.built} structures,`,
    `ate ${state.stats.eaten} meals and fed the fire ${state.stats.fed} times.`,
    '',
    'Press R to play again.',
  ], '#ffd43b');
}

function drawOver(ctx, state) {
  const phase = phaseAt(state.elapsed);
  panel(ctx, '💀 THE HOLLOW NIGHT CLAIMED WREN', [
    `Wren fell at ${clockLabel(state.elapsed)} — ${phase.name === 'NIGHT' ? 'the Howlers were too hungry' : 'hunger won before dawn'}.`,
    '',
    `She gathered ${state.stats.gathered} times and built ${state.stats.built} structures.`,
    'Next time: eat before hunger hits zero, and never let the fire die at night.',
    '',
    'Press R to try again.',
  ], '#e03131');
}
