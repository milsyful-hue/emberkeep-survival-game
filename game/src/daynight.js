// The Dawn/Dusk Cycle: turns elapsed seconds into a game-hour, a named phase
// (DAY / DUSK / NIGHT / DAWN) and a light level the renderer uses for the sky.
import { CLOCK, PHASES } from './config.js';

/** Game-hour (0-24) at `elapsed` seconds after the wreck. */
export function hourAt(elapsed) {
  return (CLOCK.startHour + elapsed / CLOCK.secondsPerHour) % 24;
}

/** The phase the clock is in at `elapsed` seconds. */
export function phaseAt(elapsed) {
  const hour = hourAt(elapsed);
  // 6am sharp is still dawn: the win screen should read DAWN, not DAY.
  // (The clock can tick a frame past 6:00 before the win screen freezes it.)
  if (hour >= CLOCK.dawnStartHour && hour <= CLOCK.dawnHour + 0.5) return PHASES[3];
  for (const phase of PHASES) {
    if (phase.from < phase.to) {
      if (hour >= phase.from && hour < phase.to) return phase;
    } else if (hour >= phase.from || hour < phase.to) return phase;
  }
  return PHASES[0];
}

/** 0 (pitch dark) to 1 (full daylight) at `elapsed` seconds. */
export function lightAt(elapsed) {
  const phase = phaseAt(elapsed);
  const hour = hourAt(elapsed);
  if (phase.name === 'DUSK') {
    const t = (hour - CLOCK.dayEndHour) / (CLOCK.duskEndHour - CLOCK.dayEndHour);
    return 1.0 + (0.55 - 1.0) * t;
  }
  if (phase.name === 'DAWN') {
    const t = (hour - CLOCK.dawnStartHour) / (CLOCK.dawnHour - CLOCK.dawnStartHour);
    return 0.14 + (0.9 - 0.14) * t;
  }
  return phase.light;
}

/** Has the clock reached dawn's end — has Wren survived the Hollow Night? */
export function dawnReached(elapsed) {
  return elapsed >= (CLOCK.dawnHour + 24 - CLOCK.startHour) * CLOCK.secondsPerHour;
}

/** "Day 1 · 21:40" style clock label for the HUD. */
export function clockLabel(elapsed) {
  const hour = hourAt(elapsed);
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  const day = 1 + Math.floor(elapsed / (24 * CLOCK.secondsPerHour));
  return `Day ${day} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Seconds left until dawn, for the objective line. */
export function secondsToDawn(elapsed) {
  const total = (CLOCK.dawnHour + 24 - CLOCK.startHour) * CLOCK.secondsPerHour;
  return Math.max(0, total - elapsed);
}
