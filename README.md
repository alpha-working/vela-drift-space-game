# Vela Drift

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) [![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/alpha-working/vela-drift-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) [![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/alpha-working/vela-drift-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A space exploration game for the make.fun bounty "Make the best space exploration game".

Chart five discoveries among the planets of the Vela Drift and bring the chart
home to Vela Station. Fuel is your route: thrust burns it, scans and surveys
cost it, and every discovery changes the next decision.

## Play

Serve the `game/` folder with any static HTTP server and open `index.html` in
a desktop browser. No network requests; everything ships in `game/`.

- WASD / arrows: thrust (drift is real)
- Shift: boost
- Space: scan pulse
- E: survey a site / dock at the station
- Mouse click: set a waypoint

## Layout

- `game/` — the playable game (index.html, style.css, src/*.js)
- `main.ts` — hand-in program; writes the dossier with `vendor/makefun-game.ts`
- `screenshots/` — renders of the game itself
