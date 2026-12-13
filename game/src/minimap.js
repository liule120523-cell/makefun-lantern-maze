// The minimap: a parchment-dark chart in the side panel that fills in tile
// by tile as the lantern explores. Explored corridors are drawn bright,
// remembered walls mid-blue, and the unexplored stays blank night — so a
// half-filled map tells the story of the run at a glance.

import { PALETTE, VIEW } from './config.js';
import { isFloor, tileIndex } from './pathfind.js';
import { exitUnlocked, exploredFraction } from './state.js';

export function drawMinimap(ctx, run, now) {
  const grid = run.level.grid;
  const boxX = VIEW.panelX + 16;
  const boxY = 142;
  const boxW = VIEW.panelW - 32;
  const boxH = 172;
  const cell = Math.min(boxW / grid.cols, boxH / grid.rows);
  const mapW = cell * grid.cols;
  const mapH = cell * grid.rows;
  const ox = boxX + (boxW - mapW) / 2;
  const oy = boxY + (boxH - mapH) / 2;

  ctx.fillStyle = '#0a1122';
  ctx.fillRect(boxX - 6, boxY - 6, boxW + 12, boxH + 12);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(boxX - 6, boxY - 6, boxW + 12, boxH + 12);

  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      if (!run.explored[tileIndex(grid, x, y)]) continue;
      ctx.fillStyle = isFloor(grid, x, y) ? '#8fb0e8' : '#33456e';
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }

  const dot = (tile, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (tile.x + 0.5) * cell, oy + (tile.y + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };

  for (const trap of run.level.traps) {
    if (run.explored[tileIndex(grid, trap.x, trap.y)]) dot(trap, PALETTE.trap, Math.max(2, cell * 0.32));
  }
  for (const key of run.level.keys) {
    if (!key.taken && (run.knownKeys || run.explored[tileIndex(grid, key.x, key.y)])) {
      dot(key, PALETTE.keyGold, Math.max(3.5, cell * 0.5));
      ctx.strokeStyle = '#7a5a00';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ox + (key.x + 0.5) * cell, oy + (key.y + 0.5) * cell, Math.max(3.5, cell * 0.5), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (run.knownExit || run.explored[tileIndex(grid, run.level.exit.x, run.level.exit.y)]) {
    const ex = ox + (run.level.exit.x + 0.5) * cell;
    const ey = oy + (run.level.exit.y + 0.5) * cell;
    const pulse = 1 + Math.sin(now / 260) * 0.25;
    ctx.strokeStyle = exitUnlocked(run) ? PALETTE.exitGreen : PALETTE.exitGold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(5, cell * 0.8) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    dot(run.level.exit, exitUnlocked(run) ? PALETTE.exitGreen : PALETTE.exitGold, Math.max(3, cell * 0.42));
  }

  // Player: a warm lantern dot with a white core, impossible to lose.
  const px = ox + run.player.x * cell;
  const py = oy + run.player.y * cell;
  ctx.fillStyle = 'rgba(255,184,77,0.45)';
  ctx.beginPath();
  ctx.arc(px, py, Math.max(7, cell * 1.1), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(4, cell * 0.62), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px, py, Math.max(1.8, cell * 0.28), 0, Math.PI * 2);
  ctx.fill();

  ctx.font = '700 17px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText(`MAP EXPLORED  ${Math.round(exploredFraction(run) * 100)}%`, boxX, boxY + boxH + 30);
  // Explored progress bar under the map.
  ctx.fillStyle = '#1b2747';
  ctx.fillRect(boxX, boxY + boxH + 40, boxW, 10);
  ctx.fillStyle = '#8fb0e8';
  ctx.fillRect(boxX, boxY + boxH + 40, boxW * exploredFraction(run), 10);
}
