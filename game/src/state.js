// Game state and rules: a run is three depths; each depth tracks the player,
// explored tiles (the map that fills as you go), timer, moves and pickups.
// Rendering reads this state; input and the main loop mutate it through here.

import { LEVELS, PLAYER, SCORE } from './config.js';
import { buildLevel } from './maze-gen.js';
import { findPath, isFloor, tileIndex } from './pathfind.js';

export function createRun() {
  return {
    mode: 'title', // title | playing | paused | levelClear | won
    levelIndex: 0,
    level: null,
    explored: null,
    player: { x: 1.5, y: 1.5, facing: 1, moving: false, walkPhase: 0 },
    path: [], // click-to-move waypoints (tile centres)
    stamina: 1,
    flaresLeft: 0,
    flareTimer: 0,
    keysHeld: 0,
    time: 0, // seconds this depth, trap penalties included
    totalTime: 0,
    moves: 0,
    totalMoves: 0,
    score: 0,
    coinsGot: 0,
    message: '',
    messageTimer: 0,
    hintTimer: 0,
    hurtTimer: 0,
    particles: [],
    lastTile: { x: 1, y: 1 },
    levelBonus: 0,
    knownExit: false,
    knownKeys: false,
  };
}

export function startLevel(run, levelIndex) {
  const config = LEVELS[levelIndex];
  run.levelIndex = levelIndex;
  run.level = buildLevel(config);
  run.level.config = config;
  run.explored = new Uint8Array(config.cols * config.rows);
  run.player.x = run.level.start.x + 0.5;
  run.player.y = run.level.start.y + 0.5;
  run.player.facing = 1;
  run.path = [];
  run.stamina = 1;
  run.flaresLeft = config.flares;
  run.flareTimer = 0;
  run.keysHeld = 0;
  run.time = 0;
  run.moves = 0;
  run.message = '';
  run.messageTimer = 0;
  run.hurtTimer = 0;
  run.particles = [];
  run.lastTile = { ...run.level.start };
  run.knownExit = false;
  run.knownKeys = false;
  revealAround(run, run.player.x, run.player.y, PLAYER.lanternRadius);
  return run;
}

export function startRun(run) {
  run.score = 0;
  run.totalTime = 0;
  run.totalMoves = 0;
  run.coinsGot = 0;
  startLevel(run, 0);
  run.mode = 'playing';
  say(run, 'Find the brass key, then reach the glowing exit!', 4);
  return run;
}

export function say(run, text, seconds = 2.6) {
  run.message = text;
  run.messageTimer = seconds;
}

export function playerTile(run) {
  return { x: Math.floor(run.player.x), y: Math.floor(run.player.y) };
}

export function exitUnlocked(run) {
  return run.keysHeld >= run.level.keys.length;
}

/** Mark every tile within radius as explored: this fills the minimap. */
export function revealAround(run, cx, cy, radius) {
  const { cols, rows } = run.level.grid;
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(cols - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(rows - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      if (dx * dx + dy * dy <= radius * radius) run.explored[tileIndex(run.level.grid, x, y)] = 1;
    }
  }
}

export function exploredFraction(run) {
  let seen = 0;
  for (const v of run.explored) seen += v;
  return seen / run.explored.length;
}

/** Fire a flare: a brief wide reveal that also marks keys and exit on the map. */
export function useFlare(run, sounds) {
  if (run.mode !== 'playing' || run.flaresLeft <= 0) return false;
  run.flaresLeft -= 1;
  run.flareTimer = PLAYER.flareSeconds;
  run.knownExit = true;
  run.knownKeys = true;
  revealAround(run, run.player.x, run.player.y, PLAYER.flareRadius);
  burst(run, run.player.x, run.player.y, '#ffd94d', 26, 3.2);
  say(run, 'Flare! Keys and exit marked on your map.', 2.4);
  sounds.flare();
  return true;
}

export function burst(run, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const v = speed * (0.4 + Math.random() * 0.6);
    run.particles.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 0.6,
      life: 0.7 + Math.random() * 0.5, maxLife: 1.2, color, size: 0.05 + Math.random() * 0.06,
    });
  }
}

/** Circle-vs-walls collision test for a candidate player position. */
function collides(grid, x, y) {
  const r = PLAYER.radius;
  const corners = [
    [x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r],
    [x, y - r], [x, y + r], [x - r, y], [x + r, y],
  ];
  return corners.some(([cx, cy]) => !isFloor(grid, Math.floor(cx), Math.floor(cy)));
}

/** Move with axis separation so the player slides along walls. */
function movePlayer(run, dx, dy, dt, speed) {
  const grid = run.level.grid;
  const nx = run.player.x + dx * speed * dt;
  if (!collides(grid, nx, run.player.y)) run.player.x = nx;
  const ny = run.player.y + dy * speed * dt;
  if (!collides(grid, run.player.x, ny)) run.player.y = ny;
}

/** Click-to-move: pathfind to a floor tile and walk the waypoints. */
export function orderMoveTo(run, tile) {
  if (run.mode !== 'playing') return false;
  const path = findPath(run.level.grid, playerTile(run), tile);
  if (!path || path.length < 2) return false;
  run.path = path.slice(1).map((t) => ({ x: t.x + 0.5, y: t.y + 0.5 }));
  return true;
}

function collectAt(run, sounds) {
  const tile = playerTile(run);
  for (const coin of run.level.coins) {
    if (!coin.taken && coin.x === tile.x && coin.y === tile.y) {
      coin.taken = true;
      run.coinsGot += 1;
      run.score += SCORE.coin;
      burst(run, coin.x + 0.5, coin.y + 0.5, '#ffd94d', 10, 1.8);
      sounds.coin();
    }
  }
  for (const key of run.level.keys) {
    if (!key.taken && key.x === tile.x && key.y === tile.y) {
      key.taken = true;
      run.keysHeld += 1;
      run.score += SCORE.key;
      burst(run, key.x + 0.5, key.y + 0.5, '#ffcf3f', 22, 2.6);
      sounds.key();
      say(run, exitUnlocked(run)
        ? 'Last key! The exit portal is open — run for the green glow!'
        : `Brass key ${run.keysHeld} of ${run.level.keys.length}. Keep searching!`, 3.2);
    }
  }
  for (const trap of run.level.traps) {
    if (trap.x === tile.x && trap.y === tile.y && trap.cooldown <= 0 && run.hurtTimer <= 0) {
      trap.sprung = true;
      trap.cooldown = 2.5;
      run.hurtTimer = 1;
      run.time += PLAYER.trapPenaltySeconds;
      run.score = Math.max(0, run.score + SCORE.trap);
      run.path = [];
      // Knockback to the tile we came from: a wrong step costs time and ground.
      run.player.x = run.lastTile.x + 0.5;
      run.player.y = run.lastTile.y + 0.5;
      burst(run, tile.x + 0.5, tile.y + 0.5, '#ff4d5e', 16, 2.4);
      say(run, `Spike trap! +${PLAYER.trapPenaltySeconds}s and knocked back.`, 2.4);
      sounds.trap();
    }
  }
  const exit = run.level.exit;
  if (tile.x === exit.x && tile.y === exit.y) {
    if (exitUnlocked(run)) {
      finishLevel(run, sounds);
    } else if (run.hintTimer <= 0) {
      run.hintTimer = 2;
      say(run, `Locked! You need ${run.level.keys.length - run.keysHeld} more brass key(s).`, 2.4);
      sounds.locked();
    }
  }
}

function finishLevel(run, sounds) {
  const par = 60 + run.levelIndex * 45;
  run.levelBonus = SCORE.levelBase + Math.max(0, Math.round((par - run.time) * 5));
  run.score += run.levelBonus;
  run.totalTime += run.time;
  run.totalMoves += run.moves;
  burst(run, run.level.exit.x + 0.5, run.level.exit.y + 0.5, '#3dff9a', 40, 3.6);
  if (run.levelIndex >= LEVELS.length - 1) {
    run.mode = 'won';
    sounds.win();
  } else {
    run.mode = 'levelClear';
    sounds.levelClear();
  }
}

/** Advance the simulation one frame. intent comes from input.js. */
export function updateRun(run, intent, dt, sounds) {
  for (const p of run.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 2.2 * dt;
    p.life -= dt;
  }
  run.particles = run.particles.filter((p) => p.life > 0);
  if (run.messageTimer > 0) run.messageTimer -= dt;
  if (run.mode !== 'playing') return;

  run.time += dt;
  if (run.hintTimer > 0) run.hintTimer -= dt;
  if (run.hurtTimer > 0) run.hurtTimer -= dt;
  if (run.flareTimer > 0) {
    run.flareTimer -= dt;
    revealAround(run, run.player.x, run.player.y, PLAYER.flareRadius);
  }
  for (const trap of run.level.traps) if (trap.cooldown > 0) trap.cooldown -= dt;

  let { dx, dy } = intent;
  if (dx !== 0 || dy !== 0) run.path = []; // keys override click-to-move
  if (dx === 0 && dy === 0 && run.path.length > 0) {
    const target = run.path[0];
    const vx = target.x - run.player.x;
    const vy = target.y - run.player.y;
    const len = Math.hypot(vx, vy);
    if (len < 0.08) run.path.shift();
    else { dx = vx / len; dy = vy / len; }
  }

  const dashing = intent.dash && run.stamina > 0.02 && (dx !== 0 || dy !== 0);
  run.stamina = Math.max(0, Math.min(1, run.stamina + (dashing ? -dt / 1.6 : dt / 2.4)));
  const speed = dashing ? PLAYER.dashSpeed : PLAYER.speed;
  const len = Math.hypot(dx, dy);
  run.player.moving = len > 0;
  if (len > 0) {
    const ux = dx / len;
    const uy = dy / len;
    if (ux !== 0) run.player.facing = Math.sign(ux);
    run.player.walkPhase += dt * (dashing ? 14 : 9);
    movePlayer(run, ux, uy, dt, speed);
    if (dashing && Math.random() < 0.5) {
      run.particles.push({
        x: run.player.x, y: run.player.y + 0.2, vx: -ux * 0.6, vy: 0.3,
        life: 0.35, maxLife: 0.35, color: '#ffb84d', size: 0.07,
      });
    }
  }

  const tile = playerTile(run);
  if (tile.x !== run.lastTile.x || tile.y !== run.lastTile.y) {
    run.moves += 1;
    sounds.step();
    collectAt(run, sounds);
    if (run.mode === 'playing') run.lastTile = tile;
  }
  revealAround(run, run.player.x, run.player.y, PLAYER.lanternRadius);
}
