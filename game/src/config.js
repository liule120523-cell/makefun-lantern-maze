// Lantern Deep — shared constants: canvas layout, palette and the three depths.
// Everything that tunes how the game looks or plays lives here so the other
// modules can stay about one job each.

export const VIEW = {
  width: 1280,
  height: 800,
  hudHeight: 76,
  boardX: 24,
  boardY: 94,
  boardW: 928,
  boardH: 682,
  panelX: 972,
  panelW: 284,
};

export const PALETTE = {
  night: '#0a0f1e',
  panel: '#121a30',
  panelEdge: '#2c3a5f',
  floorA: '#2a3a5f',
  floorB: '#233252',
  wallFace: '#566ea3',
  wallTop: '#93a9d6',
  wallShadow: '#2b3a5e',
  moss: '#4fae7a',
  lantern: '#ffb84d',
  lanternCore: '#ffe9b0',
  exitGreen: '#3dff9a',
  exitGold: '#ffd94d',
  keyGold: '#ffcf3f',
  coin: '#ffd94d',
  trap: '#ff4d5e',
  cloak: '#ff7a3c',
  ink: '#eef3ff',
  dimInk: '#9db1d8',
};

// Each depth is bigger, needs more brass keys, and seeds more spike traps.
// braid = fraction of dead ends knocked through into loops, so a wrong turn
// is a detour you can recover from rather than a long backtrack.
export const LEVELS = [
  { name: 'The Shallow Dark', cols: 21, rows: 15, keys: 1, coins: 14, traps: 5, flares: 2, braid: 0.35, seed: 1207 },
  { name: 'The Brass Warren', cols: 27, rows: 19, keys: 2, coins: 20, traps: 9, flares: 2, braid: 0.3, seed: 777 },
  { name: 'The Lantern Deep', cols: 33, rows: 23, keys: 3, coins: 26, traps: 14, flares: 3, braid: 0.25, seed: 2026 },
];

export const PLAYER = {
  radius: 0.3, // in tiles
  speed: 5.4, // tiles per second
  dashSpeed: 9.2,
  lanternRadius: 4.4, // tiles of full light around the player
  flareRadius: 9.5,
  flareSeconds: 4,
  trapPenaltySeconds: 5,
};

export const SCORE = { coin: 50, key: 250, trap: -100, levelBase: 1000 };
