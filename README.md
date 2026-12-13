# Lantern Deep

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/liule120523-cell/makefun-lantern-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/liule120523-cell/makefun-lantern-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Three dark mazes. One small light. **Lantern Deep** is a top-down maze game
where you carry a lantern through stone corridors you can only see a few
steps into. Explored tiles stay dimly lit and your minimap fills in as you
walk, so the map itself tells the story of the run.

- **Find the brass keys** hidden in far dead ends — the glowing EXIT portal
  stays locked until you hold them all.
- **Spike traps** cost +5 seconds and knock you back; wrong turns hurt.
- **Tools change the route**: dash (Shift/Space, stamina-limited) and burn a
  flare (F) to briefly reveal a wide area and mark keys + exit on the map.
- **Coins** (+50) reward detours; every run is **timed and move-counted**,
  with a speed bonus for clearing each depth.
- **Three depths**, each bigger with more keys and traps: The Shallow Dark
  (21×15), The Brass Warren (27×19), The Lantern Deep (33×23).
- Mouse click-to-move with pathfinding, synthesized WebAudio sound, pause,
  restart, mute — no assets, no network, no build step.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Mouse click | Walk there (pathfinding) |
| Shift / Space | Dash |
| F | Flare (reveal + mark map) |
| P / Esc | Pause |
| R | Restart run |
| M | Mute |

## Run it

```sh
node serve.ts          # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. Screenshot poses used for
`screenshots/` are real game states: `?shot=cover`, `?shot=title`,
`?shot=deep`, `?shot=win`.

Hand in the entry (copies `game/` + `screenshots/` and writes the dossier):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/config.js` — layout, palette, level definitions
- `game/src/rng.js` — seeded deterministic randomness
- `game/src/maze-gen.js` — recursive-backtracker maze + braid loops + item placement
- `game/src/pathfind.js` — BFS distances and click-to-move paths
- `game/src/state.js` — run state and rules (timer, moves, traps, flares)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound bank
- `game/src/render.js` — world, fog of war, lantern light, actors
- `game/src/minimap.js` — the map that fills as you explore
- `game/src/hud.js` — top bar, side panel, title/clear/win screens
- `game/src/main.js` — frame loop and screenshot staging

MIT licensed. An original game built for the make.fun best-maze-game bounty.
