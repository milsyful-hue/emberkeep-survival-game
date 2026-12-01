# 🔥 Wren's Emberkeep — Survive the Hollow Night

[![Competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/milsyful-hue/emberkeep-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/milsyful-hue/emberkeep-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original 2D survival game for the make.fun bounty **"Make the best survival game"**. It runs offline in a desktop browser from static files — no network requests, no build step.

## The story

Wren, a young firekeeper, wrecked her lantern-boat on a wild isle. Night is coming — and the Hollow Night is full of Howlers. Gather, build, keep the fire alive… and survive until dawn.

## The six named systems

1. **Dawn/Dusk Cycle** — a real clock (3pm → 6am). Day is for gathering; dusk warns you; night brings the danger; dawn is the win.
2. **Hunger & Health** — hunger always drains. Forage berries and mushrooms and eat them (Q); empty hunger drains health, and 0 health ends the run.
3. **Satchel Inventory** — a small inventory bar: wood, stone, berries, fiber, mushrooms.
4. **Gather & Build** — chop pines for wood, mine rocks for stone, pick berries and fiber, then build a **campfire** (5 wood + 3 stone) and a **shelter** (8 wood + 4 fiber).
5. **Night Howlers** — wolves that slip out of the dark at night and pace the edge of the firelight. When the flame burns low they close in and bite.
6. **Hearthflame** — the campfire's strength meter. It burns down over time; feed it a log of wood (F) to push the light — and the Howlers — back out.

Every resource spent is a choice: a log fed to the fire is a log you can't build with, and a berry eaten now is one you won't have at midnight. The shelter slowly warms Wren's health back through the night — if she built it in time.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move Wren |
| E | Gather / chop the nearest resource |
| Q | Eat berries (then mushrooms) |
| F | Feed one wood to the campfire |
| 1 | Build campfire (5 wood, 3 stone) |
| 2 | Build shelter (8 wood, 4 fiber) |
| Enter / click | Start · R — play again |

Mouse users can also click the build entries in the bottom bar.

## Win / lose

- **Win:** survive until dawn (6am) — the dawn-victory screen.
- **Lose:** health reaches 0 — starvation or Howler bites.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshot scenes are staged deterministically from the URL — `?shot=day|night|gather|dawn&seed=20261201` plays the real rules forward from a fresh world with a fixed seed, so each screenshot is a real render of the game's own code.

## Structure

- `game/index.html` — the page; `game/src/main.js` — game loop and wiring
- `game/src/config.js` — all tuning numbers (clock, hunger, fire, costs)
- `game/src/world.js` — island generation + the per-frame step
- `game/src/daynight.js` — the Dawn/Dusk Cycle (clock, phases, light)
- `game/src/player.js` — Wren, prompts and the build menu
- `game/src/gather.js` — chopping and picking resources
- `game/src/build.js` — campfire, shelter, feeding the fire, eating
- `game/src/howlers.js` — the Night Howlers' pack AI
- `game/src/render.js` — canvas drawing: isle, light, HUD and screens
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — deterministic screenshot staging (autopilot)
- `game/src/random.js` — seeded RNG

All art is drawn in code (canvas shapes, no image files), all names are original, and the game loads nothing from the network.

## License

MIT — see [LICENSE](LICENSE).
