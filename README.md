# Vela Drift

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
