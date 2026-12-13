// Lantern Deep entry point: wires input, state, rendering and sound into
// the frame loop, and stages deterministic scenes for screenshots when the
// page is opened with ?shot=cover|title|deep|win (real game state, posed).

import { LEVELS, PLAYER, VIEW } from './config.js';
import { SoundBank } from './audio.js';
import { createInput } from './input.js';
import {
  createRun, startLevel, startRun, updateRun, useFlare, orderMoveTo,
  revealAround, say,
} from './state.js';
import { drawWorld, pixelToTile } from './render.js';
import { drawMinimap } from './minimap.js';
import {
  drawHud, drawSidePanel, drawObjectiveAndLegend, drawMessage,
  drawTitleScreen, drawLevelClear, drawWinScreen, drawPause,
} from './hud.js';
import { bfsDistances, findPath, tileIndex } from './pathfind.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const sounds = new SoundBank();
const run = createRun();
startLevel(run, 0);
run.mode = 'title';
// Behind the title, the first maze glows faintly around the start.
revealAround(run, 6, 5, 7);

function confirm() {
  sounds.ensureStarted();
  if (run.mode === 'title' || run.mode === 'won') startRun(run);
  else if (run.mode === 'levelClear') {
    startLevel(run, run.levelIndex + 1);
    run.mode = 'playing';
    say(run, `${run.level.config.name}: ${run.level.keys.length} keys this time.`, 3.4);
  } else if (run.mode === 'paused') run.mode = 'playing';
}

const input = createInput(canvas, {
  onAnyKey: () => sounds.ensureStarted(),
  onFlare: () => useFlare(run, sounds),
  onPause: () => {
    if (run.mode === 'playing') run.mode = 'paused';
    else if (run.mode === 'paused') run.mode = 'playing';
  },
  onRestart: () => { if (run.mode !== 'title') startRun(run); },
  onMute: () => say(run, sounds.toggleMute() ? 'Sound off (M)' : 'Sound on (M)', 1.6),
  onConfirm: confirm,
  onClick: (x, y) => {
    if (run.mode !== 'playing') { confirm(); return; }
    const tile = pixelToTile(run, x, y);
    if (tile) orderMoveTo(run, tile);
  },
});

function draw(now) {
  ctx.fillStyle = '#0a0f1e';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawWorld(ctx, run, now);
  drawSidePanel(ctx, run);
  drawMinimap(ctx, run, now);
  drawObjectiveAndLegend(ctx, run);
  drawHud(ctx, run);
  if (run.mode === 'playing' || run.mode === 'paused') drawMessage(ctx, run);
  if (run.mode === 'title') drawTitleScreen(ctx, run, now);
  if (run.mode === 'levelClear') drawLevelClear(ctx, run);
  if (run.mode === 'won') drawWinScreen(ctx, run);
  if (run.mode === 'paused') drawPause(ctx);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateRun(run, input.moveIntent(), dt, sounds);
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---------------------------------------------------------------------------
// Screenshot staging: pose real runs so each shot shows a different facet —
// mid-run with the exit in reach, the title, a flare in the deepest maze,
// and the escape screen. No staging text is drawn.
// ---------------------------------------------------------------------------

/** Explore the maze out to a BFS distance that covers about `fraction`. */
function exploreToFraction(fraction) {
  const grid = run.level.grid;
  const dist = bfsDistances(grid, run.level.start);
  const distances = [];
  for (let i = 0; i < dist.length; i++) if (dist[i] >= 0) distances.push(dist[i]);
  distances.sort((a, b) => a - b);
  const cutoff = distances[Math.floor(distances.length * fraction)] ?? 0;
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const d = dist[tileIndex(grid, x, y)];
      if (d >= 0 && d <= cutoff) revealAround(run, x + 0.5, y + 0.5, 1.6);
    }
  }
}

/** Put the player `steps` tiles short of the exit along the solution path. */
function standNearExit(steps) {
  const path = findPath(run.level.grid, run.level.start, run.level.exit);
  const tile = path[Math.max(0, path.length - 1 - steps)];
  run.player.x = tile.x + 0.5;
  run.player.y = tile.y + 0.5;
  run.lastTile = { ...tile };
  revealAround(run, run.player.x, run.player.y, PLAYER.lanternRadius);
}

function collectSomeCoins(count) {
  let got = 0;
  for (const coin of run.level.coins) {
    if (got >= count) break;
    if (run.explored[tileIndex(run.level.grid, coin.x, coin.y)]) {
      coin.taken = true;
      got++;
    }
  }
  run.coinsGot = got;
  run.score += got * 50;
}

function stageShot(name) {
  if (name === 'cover') {
    startLevel(run, 1);
    run.mode = 'playing';
    exploreToFraction(0.62);
    for (const key of run.level.keys) key.taken = true;
    run.keysHeld = run.level.keys.length;
    run.knownExit = true;
    run.knownKeys = true;
    collectSomeCoins(9);
    run.score += 500;
    // Mid-maze with the lantern lit; the open portal glows top-right.
    const path = findPath(run.level.grid, run.level.start, run.level.exit);
    const tile = path[Math.floor(path.length * 0.52)];
    run.player.x = tile.x + 0.5;
    run.player.y = tile.y + 0.5;
    run.lastTile = { ...tile };
    revealAround(run, run.player.x, run.player.y, PLAYER.lanternRadius);
    run.time = 83;
    run.moves = 147;
    run.flaresLeft = 1;
    say(run, 'Last key! The exit portal is open — run for the green glow!', 99);
  } else if (name === 'title') {
    startLevel(run, 0);
    run.mode = 'title';
    exploreToFraction(0.3);
    run.player.x = 5.5;
    run.player.y = 4.5;
    revealAround(run, run.player.x, run.player.y, PLAYER.lanternRadius + 1);
  } else if (name === 'deep') {
    startLevel(run, 2);
    run.mode = 'playing';
    exploreToFraction(0.45);
    run.level.keys[0].taken = true;
    run.keysHeld = 1;
    run.knownExit = true;
    run.knownKeys = true;
    collectSomeCoins(11);
    run.score += 800;
    // Stand mid-maze and burn a flare so traps, coins and keys all show.
    const path = findPath(run.level.grid, run.level.start, run.level.exit);
    const tile = path[Math.floor(path.length * 0.55)];
    run.player.x = tile.x + 0.5;
    run.player.y = tile.y + 0.5;
    run.lastTile = { ...tile };
    run.flareTimer = PLAYER.flareSeconds;
    revealAround(run, run.player.x, run.player.y, PLAYER.flareRadius);
    run.time = 154;
    run.moves = 231;
    run.flaresLeft = 2;
    say(run, 'Flare! Keys and exit marked on your map.', 99);
  } else if (name === 'win') {
    startLevel(run, 2);
    exploreToFraction(0.85);
    for (const key of run.level.keys) key.taken = true;
    run.keysHeld = run.level.keys.length;
    run.knownExit = true;
    collectSomeCoins(18);
    standNearExit(1);
    run.time = 196;
    run.moves = 312;
    run.totalTime = 83 + 141 + 196;
    run.totalMoves = 147 + 228 + 312;
    run.score += 3450;
    run.mode = 'won';
    for (let i = 0; i < 3; i++) {
      revealAround(run, run.level.exit.x + 0.5, run.level.exit.y + 0.5, 3 + i * 2);
    }
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

// Exposed for debugging in the console; harmless in play.
window.lanternDeep = { run, LEVELS };
