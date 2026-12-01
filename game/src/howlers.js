// Night Howlers: the wolf threat. At night they slip out of the dark and circle
// Wren; the campfire's light holds them at the edge of its glow, but when the
// Hearthflame burns low — or there is no fire at all — they close in and bite.
import { HOWLERS, FIRE, WORLD } from './config.js';
import { fireLightRadius } from './world.js';

/** Spawn one howler just outside the isle, on the side farthest from Wren. */
function spawnHowler(state) {
  const p = state.player;
  const side = Math.floor(Math.random() * 4);
  let x;
  let y;
  if (side === 0) { x = -HOWLERS.spawnMargin; y = Math.random() * WORLD.height; }
  else if (side === 1) { x = WORLD.width + HOWLERS.spawnMargin; y = Math.random() * WORLD.height; }
  else if (side === 2) { x = Math.random() * WORLD.width; y = -HOWLERS.spawnMargin; }
  else { x = Math.random() * WORLD.width; y = WORLD.height + HOWLERS.spawnMargin; }
  state.howlers.push({ x, y, cooldown: 0, phase: Math.random() * Math.PI * 2, bite: 0 });
}

/** Advance the pack: spawn on a timer, circle the light, attack when it fails. */
export function updateHowlers(state, dt) {
  const p = state.player;
  state.howlerTimer -= dt;
  if (state.howlerTimer <= 0 && state.howlers.length < HOWLERS.maxPack) {
    spawnHowler(state);
    state.howlerTimer = HOWLERS.spawnEverySeconds;
  }
  const light = fireLightRadius(state);
  const fireStrong = state.fire !== null && state.fire.flame > FIRE.howlerRepelFlame;
  for (const howler of state.howlers) {
    howler.cooldown = Math.max(0, howler.cooldown - dt);
    howler.bite = Math.max(0, howler.bite - dt * 2);
    howler.phase += dt * 0.9;
    // Where the howler wants to go. When the Hearthflame burns strong, a
    // howler will only come as far as the light's edge, then pace around it
    // — it never walks through Wren to get there. When the fire is weak or
    // dead, there is nothing holding it back: it comes straight for Wren.
    let targetX = p.x;
    let targetY = p.y;
    if (fireStrong) {
      const dx = howler.x - state.fire.x;
      const dy = howler.y - state.fire.y;
      const edge = light + HOWLERS.circleDistance;
      // A point on the light's edge, a little ahead of the howler's own
      // angle, so it walks up to the edge and then paces around the fire.
      const angle = Math.atan2(dy, dx) + 0.45;
      targetX = state.fire.x + Math.cos(angle) * edge;
      targetY = state.fire.y + Math.sin(angle) * edge;
    }
    const dx = targetX - howler.x;
    const dy = targetY - howler.y;
    const dist = Math.hypot(dx, dy);
    const speed = HOWLERS.speed * (fireStrong ? 0.85 : 1.15);
    if (dist > 4) {
      howler.x += (dx / dist) * speed * dt;
      howler.y += (dy / dist) * speed * dt;
    }
    // A howler that reaches Wren bites: health down, a shake, a short cooldown.
    const toPlayer = Math.hypot(p.x - howler.x, p.y - howler.y);
    if (toPlayer < HOWLERS.attackRange && howler.cooldown <= 0) {
      state.health = Math.max(0, state.health - HOWLERS.attackDamage);
      howler.cooldown = HOWLERS.attackCooldownSeconds;
      howler.bite = 1;
      state.shake = 1;
      // The bite shoves Wren back a step.
      const push = 26;
      const px = (p.x - howler.x) / (toPlayer || 1);
      const py = (p.y - howler.y) / (toPlayer || 1);
      p.x = Math.max(46, Math.min(WORLD.width - 46, p.x + px * push));
      p.y = Math.max(46, Math.min(WORLD.height - 46, p.y + py * push));
    }
  }
}
