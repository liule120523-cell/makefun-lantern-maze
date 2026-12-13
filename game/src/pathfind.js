// Breadth-first search over the tile grid: distances for placing the exit,
// keys and traps far from the start, and paths for click-to-move.

export const DIRS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function tileIndex(grid, x, y) {
  return y * grid.cols + x;
}

export function isFloor(grid, x, y) {
  return x >= 0 && y >= 0 && x < grid.cols && y < grid.rows && grid.tiles[tileIndex(grid, x, y)] === 0;
}

/** BFS distance (in tiles) from a start tile to every reachable floor tile. */
export function bfsDistances(grid, start) {
  const dist = new Int32Array(grid.cols * grid.rows).fill(-1);
  const queue = [start];
  dist[tileIndex(grid, start.x, start.y)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d = dist[tileIndex(grid, cur.x, cur.y)];
    for (const dir of DIRS) {
      const nx = cur.x + dir.x;
      const ny = cur.y + dir.y;
      if (!isFloor(grid, nx, ny)) continue;
      const i = tileIndex(grid, nx, ny);
      if (dist[i] !== -1) continue;
      dist[i] = d + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

/** Shortest tile path from start to goal (both inclusive), or null. */
export function findPath(grid, start, goal) {
  if (!isFloor(grid, goal.x, goal.y)) return null;
  const prev = new Int32Array(grid.cols * grid.rows).fill(-2);
  const queue = [start];
  prev[tileIndex(grid, start.x, start.y)] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === goal.x && cur.y === goal.y) break;
    for (const dir of DIRS) {
      const nx = cur.x + dir.x;
      const ny = cur.y + dir.y;
      if (!isFloor(grid, nx, ny)) continue;
      const i = tileIndex(grid, nx, ny);
      if (prev[i] !== -2) continue;
      prev[i] = tileIndex(grid, cur.x, cur.y);
      queue.push({ x: nx, y: ny });
    }
  }
  const goalIndex = tileIndex(grid, goal.x, goal.y);
  if (prev[goalIndex] === -2) return null;
  const path = [];
  for (let i = goalIndex; i !== -1; i = prev[i]) {
    path.push({ x: i % grid.cols, y: Math.floor(i / grid.cols) });
  }
  return path.reverse();
}

/** The reachable floor tile farthest (by BFS) from the start. */
export function farthestTile(grid, dist) {
  let best = { x: 1, y: 1 };
  let bestDist = -1;
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const d = dist[tileIndex(grid, x, y)];
      if (d > bestDist) {
        bestDist = d;
        best = { x, y };
      }
    }
  }
  return { tile: best, distance: bestDist };
}
