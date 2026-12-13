// Maze generation: a recursive backtracker carves the corridors, then a
// "braid" pass knocks through some dead ends so routes loop back on
// themselves. Items are placed by BFS distance so the exit is the farthest
// walk, keys hide in distant dead ends, and traps guard tempting shortcuts.

import { makeRng, randInt, shuffled, tileHash } from './rng.js';
import { bfsDistances, farthestTile, isFloor, tileIndex, DIRS } from './pathfind.js';

/** Carve a maze on an odd-sized tile grid. tiles: 1 = wall, 0 = floor. */
export function carveMaze(cols, rows, rng) {
  const tiles = new Uint8Array(cols * rows).fill(1);
  const at = (x, y) => y * cols + x;
  const stack = [{ x: 1, y: 1 }];
  tiles[at(1, 1)] = 0;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const dir of DIRS) {
      const nx = cur.x + dir.x * 2;
      const ny = cur.y + dir.y * 2;
      if (nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && tiles[at(nx, ny)] === 1) {
        options.push({ dir, nx, ny });
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[randInt(rng, options.length)];
    tiles[at(cur.x + pick.dir.x, cur.y + pick.dir.y)] = 0;
    tiles[at(pick.nx, pick.ny)] = 0;
    stack.push({ x: pick.nx, y: pick.ny });
  }
  return { cols, rows, tiles };
}

/** Open a share of dead ends into loops by removing one wall beside each. */
export function braidMaze(grid, rng, fraction) {
  const deadEnds = [];
  for (let y = 1; y < grid.rows - 1; y++) {
    for (let x = 1; x < grid.cols - 1; x++) {
      if (!isFloor(grid, x, y)) continue;
      const open = DIRS.filter((d) => isFloor(grid, x + d.x, y + d.y));
      if (open.length === 1) deadEnds.push({ x, y });
    }
  }
  for (const end of shuffled(rng, deadEnds)) {
    if (rng() > fraction) continue;
    const walls = DIRS.filter((d) => {
      const wx = end.x + d.x;
      const wy = end.y + d.y;
      return wx > 0 && wy > 0 && wx < grid.cols - 1 && wy < grid.rows - 1 &&
        grid.tiles[tileIndex(grid, wx, wy)] === 1 && isFloor(grid, end.x + d.x * 2, end.y + d.y * 2);
    });
    if (walls.length === 0) continue;
    const d = walls[randInt(rng, walls.length)];
    grid.tiles[tileIndex(grid, end.x + d.x, end.y + d.y)] = 0;
  }
  return grid;
}

/** Floor tiles sorted farthest-first from the start, for item placement. */
function tilesByDistance(grid, dist) {
  const tiles = [];
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const d = dist[tileIndex(grid, x, y)];
      if (d > 0) tiles.push({ x, y, d });
    }
  }
  return tiles.sort((a, b) => b.d - a.d);
}

function isDeadEnd(grid, x, y) {
  return DIRS.filter((d) => isFloor(grid, x + d.x, y + d.y)).length === 1;
}

/**
 * Build one level: grid plus start, exit, keys, coins and traps.
 * Keys prefer far dead ends (worth the detour); traps avoid the start area
 * and never sit on the exit or a key.
 */
export function buildLevel(levelConfig) {
  const rng = makeRng(levelConfig.seed);
  const grid = braidMaze(carveMaze(levelConfig.cols, levelConfig.rows, rng), rng, levelConfig.braid);
  const start = { x: 1, y: 1 };
  const dist = bfsDistances(grid, start);
  const exit = farthestTile(grid, dist).tile;
  const taken = new Set([tileIndex(grid, start.x, start.y), tileIndex(grid, exit.x, exit.y)]);
  const claim = (tile) => taken.add(tileIndex(grid, tile.x, tile.y));
  const free = (tile) => !taken.has(tileIndex(grid, tile.x, tile.y));

  const byDistance = tilesByDistance(grid, dist);
  const keys = [];
  const keyCandidates = byDistance.filter((t) => t.d > 12 && free(t));
  const deadEndKeys = keyCandidates.filter((t) => isDeadEnd(grid, t.x, t.y));
  for (const pool of [deadEndKeys, keyCandidates]) {
    for (const tile of pool) {
      if (keys.length >= levelConfig.keys) break;
      if (!free(tile)) continue;
      if (keys.some((k) => Math.abs(k.x - tile.x) + Math.abs(k.y - tile.y) < 8)) continue;
      keys.push({ x: tile.x, y: tile.y, taken: false });
      claim(tile);
    }
  }

  const midTiles = shuffled(rng, byDistance.filter((t) => t.d >= 5 && free(t)));
  const traps = [];
  for (const tile of midTiles) {
    if (traps.length >= levelConfig.traps) break;
    if (tile.x === exit.x && tile.y === exit.y) continue;
    if (traps.some((t) => Math.abs(t.x - tile.x) + Math.abs(t.y - tile.y) < 4)) continue;
    traps.push({ x: tile.x, y: tile.y, sprung: false, cooldown: 0 });
    claim(tile);
  }

  const coins = [];
  for (const tile of shuffled(rng, byDistance.filter((t) => t.d >= 3 && free(t)))) {
    if (coins.length >= levelConfig.coins) break;
    if (coins.some((c) => Math.abs(c.x - tile.x) + Math.abs(c.y - tile.y) < 3)) continue;
    coins.push({ x: tile.x, y: tile.y, taken: false, phase: tileHash(tile.x, tile.y, 7) * Math.PI * 2 });
    claim(tile);
  }

  return { grid, start, exit, keys, coins, traps, distFromStart: dist };
}
