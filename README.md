# Aurora Ridge — Sky Courier

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/leisdat/aurora-ridge-sky-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/leisdat/aurora-ridge-sky-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

An original flight game for the make.fun bounty [Make the best flight game](https://make.fun/bounty/best-flight-game-20261126-0057).

You fly the little courier plane **Kestrel** down the coastal Aurora Ridge
valley at dawn. Thread all **8 golden rings** in order — centre hits pay
best — then slow down, line up, and land gently on the runway by the sea
before the fuel runs out. Banked turns, a real stall, fuel burn and airframe
damage make every sortie a set of decisions, not a joyride.

## Views

- **Chase view** — the Kestrel in frame over ridge, village, beach and sea.
- **Cockpit view** (press `C`) — cowl, yoke and a lit dashboard with dial
  gauges, plus the full HUD: altitude, speed, heading, compass strip,
  artificial horizon, throttle / fuel / airframe bars and the mission line.

## Controls

| Key | Action |
| --- | --- |
| ↑ / ↓ | Climb / descend |
| ← / → or A / D | Bank left / right |
| W / S | Throttle up / down |
| Hold mouse | Steer with the mouse |
| C | Toggle chase / cockpit camera |
| Enter / click | Start |
| R | Fly again |

## Layout

- `game/index.html` + `game/style.css` — the page, no build step, no network.
- `game/src/flight-model.js` — the Kestrel's flight physics.
- `game/src/terrain.js` — the seeded coastal valley, runway and ring course.
- `game/src/render-world.js` — perspective world, plane and cockpit drawing.
- `game/src/hud.js` — instruments and HUD.
- `game/src/missions.js` — the courier sortie: rings, landing judgement, ends.
- `game/src/input.js` — keyboard and mouse controls.
- `game/src/shots.js` — deterministic set-ups for the maker's screenshots.
- `game/src/main.js` — the flight loop and screens.
- `main.ts` — the hand-in program; `vendor/makefun-game.ts` is the kit's
  library, unchanged.

Run locally with `node serve.ts`, then open http://localhost:8080.
Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed — see `LICENSE`.
