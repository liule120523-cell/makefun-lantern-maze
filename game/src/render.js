// World rendering: stone walls with a lit top bevel, moss, wall torches,
// the lantern's warm pool of light over fog of war, and every actor drawn
// as vector shapes (no image assets). Explored tiles stay dimly visible so
// the maze you have walked reads at a glance; unexplored stone is a faint
// silhouette in the dark.

import { PALETTE, PLAYER, VIEW } from './config.js';
import { tileHash } from './rng.js';
import { isFloor, tileIndex } from './pathfind.js';
import { exitUnlocked } from './state.js';

/** Pixel geometry of the board for the current level's grid. */
export function boardGeometry(grid) {
  const tile = Math.floor(Math.min(VIEW.boardW / grid.cols, VIEW.boardH / grid.rows));
  const w = tile * grid.cols;
  const h = tile * grid.rows;
  return {
    tile,
    x: VIEW.boardX + Math.floor((VIEW.boardW - w) / 2),
    y: VIEW.boardY + Math.floor((VIEW.boardH - h) / 2),
    w,
    h,
  };
}

/** Convert a canvas pixel to a maze tile, or null outside the board. */
export function pixelToTile(run, px, py) {
  const geo = boardGeometry(run.level.grid);
  const tx = Math.floor((px - geo.x) / geo.tile);
  const ty = Math.floor((py - geo.y) / geo.tile);
  if (tx < 0 || ty < 0 || tx >= run.level.grid.cols || ty >= run.level.grid.rows) return null;
  return { x: tx, y: ty };
}

function lightRadius(run) {
  return run.flareTimer > 0 ? PLAYER.flareRadius : PLAYER.lanternRadius;
}

/** 0 = unseen dark, 1 = remembered, 2 = inside the lantern light. */
function tileVisibility(run, x, y) {
  const dx = x + 0.5 - run.player.x;
  const dy = y + 0.5 - run.player.y;
  const r = lightRadius(run);
  if (dx * dx + dy * dy <= r * r) return 2;
  return run.explored[tileIndex(run.level.grid, x, y)] ? 1 : 0;
}

function drawFloorTile(ctx, px, py, tile, x, y) {
  ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floorA : PALETTE.floorB;
  ctx.fillRect(px, py, tile, tile);
  // Flagstone seams and the odd crack, stable per tile.
  ctx.strokeStyle = 'rgba(10,15,30,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, tile - 1, tile - 1);
  if (tileHash(x, y, 3) > 0.82) {
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.moveTo(px + tile * 0.2, py + tile * 0.7);
    ctx.lineTo(px + tile * 0.5, py + tile * 0.45);
    ctx.lineTo(px + tile * 0.8, py + tile * 0.6);
    ctx.stroke();
  }
}

function drawWallTile(ctx, grid, px, py, tile, x, y, lit) {
  const bevel = Math.max(3, tile * 0.22);
  ctx.fillStyle = PALETTE.wallShadow;
  ctx.fillRect(px, py, tile, tile);
  ctx.fillStyle = PALETTE.wallFace;
  ctx.fillRect(px, py + bevel * 0.4, tile, tile - bevel * 0.4);
  // Lit top face: the bevel that makes corridors read instantly.
  ctx.fillStyle = PALETTE.wallTop;
  ctx.fillRect(px, py, tile, bevel);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(px, py, tile, 2);
  // Brick joints, offset per row.
  ctx.strokeStyle = 'rgba(16,24,48,0.45)';
  ctx.lineWidth = 1;
  const joint = px + ((x + (y % 2) * 0.5) % 1) * tile;
  ctx.beginPath();
  ctx.moveTo(joint, py + bevel);
  ctx.lineTo(joint, py + tile);
  ctx.moveTo(px, py + tile * 0.62);
  ctx.lineTo(px + tile, py + tile * 0.62);
  ctx.stroke();
  // Moss creeping over some stones.
  if (tileHash(x, y, 5) > 0.68) {
    ctx.fillStyle = PALETTE.moss;
    for (let i = 0; i < 4; i++) {
      const mx = px + tileHash(x, y, 10 + i) * tile * 0.85;
      const my = py + bevel + tileHash(x, y, 20 + i) * tile * 0.6;
      ctx.beginPath();
      ctx.arc(mx, my, tile * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A torch on the odd wall that faces a corridor.
  if (lit && tileHash(x, y, 9) > 0.9 && isFloor(grid, x, y + 1)) drawTorch(ctx, px + tile / 2, py + tile * 0.55, tile);
}

function drawTorch(ctx, cx, cy, tile) {
  const flicker = 0.85 + Math.sin(performance.now() / 90 + cx) * 0.15;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, tile * 1.5);
  glow.addColorStop(0, 'rgba(255,170,60,0.5)');
  glow.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - tile * 1.5, cy - tile * 1.5, tile * 3, tile * 3);
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(cx - 2, cy, 4, tile * 0.32);
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath();
  ctx.ellipse(cx, cy - tile * 0.1, tile * 0.11 * flicker, tile * 0.2 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(cx, cy - tile * 0.06, tile * 0.05, tile * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCoin(ctx, cx, cy, tile, phase, now) {
  const squash = Math.abs(Math.sin(now / 420 + phase)) * 0.55 + 0.45;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(squash, 1);
  ctx.fillStyle = PALETTE.coin;
  ctx.beginPath();
  ctx.arc(0, 0, tile * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fff0a8';
  ctx.beginPath();
  ctx.arc(-tile * 0.06, -tile * 0.06, tile * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawKey(ctx, cx, cy, tile, now) {
  const bob = Math.sin(now / 380 + cx) * tile * 0.06;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(-0.6);
  ctx.shadowColor = PALETTE.keyGold;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = PALETTE.keyGold;
  ctx.lineWidth = Math.max(3, tile * 0.11);
  ctx.beginPath();
  ctx.arc(-tile * 0.16, 0, tile * 0.17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(tile * 0.34, 0);
  ctx.moveTo(tile * 0.24, 0);
  ctx.lineTo(tile * 0.24, tile * 0.16);
  ctx.moveTo(tile * 0.36, 0);
  ctx.lineTo(tile * 0.36, tile * 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawTrap(ctx, px, py, tile, sprung) {
  ctx.fillStyle = sprung ? '#5e2430' : '#7a2432';
  ctx.fillRect(px + 2, py + 2, tile - 4, tile - 4);
  ctx.fillStyle = sprung ? '#c9d4ea' : PALETTE.trap;
  const spikes = 4;
  for (let i = 0; i < spikes; i++) {
    const sx = px + tile * (0.16 + i * 0.22);
    ctx.beginPath();
    ctx.moveTo(sx, py + tile * 0.82);
    ctx.lineTo(sx + tile * 0.09, py + tile * 0.3);
    ctx.lineTo(sx + tile * 0.18, py + tile * 0.82);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,77,94,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
}

/** The exit portal: a swirling green-gold ring with a beacon of light. */
export function drawExitPortal(ctx, cx, cy, tile, unlocked, now) {
  const pulse = 1 + Math.sin(now / 300) * 0.07;
  const beam = ctx.createLinearGradient(cx, cy - tile * 2.2, cx, cy);
  beam.addColorStop(0, 'rgba(61,255,154,0)');
  beam.addColorStop(1, unlocked ? 'rgba(61,255,154,0.4)' : 'rgba(255,217,77,0.3)');
  ctx.fillStyle = beam;
  ctx.fillRect(cx - tile * 0.34, cy - tile * 2.2, tile * 0.68, tile * 2.2);

  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, tile * 1.25);
  halo.addColorStop(0, unlocked ? 'rgba(61,255,154,0.55)' : 'rgba(255,217,77,0.45)');
  halo.addColorStop(1, 'rgba(61,255,154,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - tile * 1.25, cy - tile * 1.25, tile * 2.5, tile * 2.5);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = unlocked ? '#0d5c36' : '#5c4a0d';
  ctx.beginPath();
  ctx.ellipse(0, 0, tile * 0.42, tile * 0.54, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let ring = 0; ring < 3; ring++) {
    ctx.strokeStyle = ring % 2 ? PALETTE.exitGold : PALETTE.exitGreen;
    ctx.lineWidth = Math.max(2, tile * 0.08);
    ctx.beginPath();
    ctx.ellipse(0, 0, tile * (0.44 - ring * 0.11), tile * (0.56 - ring * 0.13),
      Math.sin(now / 500 + ring) * 0.35, now / 700 + ring * 2.1, now / 700 + ring * 2.1 + Math.PI * 1.45);
    ctx.stroke();
  }
  ctx.fillStyle = '#eafff2';
  ctx.beginPath();
  ctx.ellipse(0, 0, tile * 0.1, tile * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.font = `900 ${Math.max(13, tile * 0.42)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(4,20,12,0.9)';
  const label = unlocked ? 'EXIT' : 'EXIT ✕';
  ctx.strokeText(label, cx, cy - tile * 0.62);
  ctx.fillStyle = unlocked ? PALETTE.exitGreen : PALETTE.exitGold;
  ctx.fillText(label, cx, cy - tile * 0.62);
}

/** The lantern-bearer: orange cloak, hood, and the lantern swinging ahead. */
export function drawPlayer(ctx, run, cx, cy, tile, now) {
  const p = run.player;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * tile * 0.06 : Math.sin(now / 600) * tile * 0.02;
  const hurt = run.hurtTimer > 0 && Math.floor(now / 90) % 2 === 0;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(p.facing, 1);
  // Soft shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, tile * 0.34 + bob, tile * 0.3, tile * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak
  ctx.fillStyle = hurt ? '#ffffff' : PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(0, -tile * 0.42);
  ctx.quadraticCurveTo(tile * 0.34, -tile * 0.1, tile * 0.3, tile * 0.36);
  ctx.quadraticCurveTo(0, tile * 0.46, -tile * 0.3, tile * 0.36);
  ctx.quadraticCurveTo(-tile * 0.34, -tile * 0.1, 0, -tile * 0.42);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.moveTo(0, -tile * 0.42);
  ctx.quadraticCurveTo(tile * 0.34, -tile * 0.1, tile * 0.3, tile * 0.36);
  ctx.quadraticCurveTo(tile * 0.1, tile * 0.42, 0, tile * 0.4);
  ctx.closePath();
  ctx.fill();
  // Hood and face
  ctx.fillStyle = hurt ? '#ffe9b0' : '#c24e1d';
  ctx.beginPath();
  ctx.arc(0, -tile * 0.3, tile * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9b3';
  ctx.beginPath();
  ctx.arc(tile * 0.05, -tile * 0.27, tile * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#26304d';
  ctx.beginPath();
  ctx.arc(tile * 0.11, -tile * 0.29, tile * 0.028, 0, Math.PI * 2);
  ctx.fill();
  // Arm + lantern
  const swing = p.moving ? Math.sin(p.walkPhase) * tile * 0.05 : 0;
  ctx.strokeStyle = '#c24e1d';
  ctx.lineWidth = Math.max(3, tile * 0.1);
  ctx.beginPath();
  ctx.moveTo(tile * 0.16, -tile * 0.05);
  ctx.lineTo(tile * 0.38, tile * 0.1 + swing);
  ctx.stroke();
  const lx = tile * 0.44;
  const ly = tile * 0.22 + swing;
  ctx.shadowColor = PALETTE.lantern;
  ctx.shadowBlur = 22;
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.fillRect(lx - tile * 0.09, ly - tile * 0.11, tile * 0.18, tile * 0.22);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#5a4020';
  ctx.lineWidth = 2;
  ctx.strokeRect(lx - tile * 0.09, ly - tile * 0.11, tile * 0.18, tile * 0.22);
  ctx.beginPath();
  ctx.moveTo(lx - tile * 0.09, ly - tile * 0.11);
  ctx.lineTo(lx, ly - tile * 0.2);
  ctx.lineTo(lx + tile * 0.09, ly - tile * 0.11);
  ctx.stroke();
  ctx.restore();
}

function drawParticles(ctx, run, geo) {
  for (const p of run.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(geo.x + p.x * geo.tile, geo.y + p.y * geo.tile, p.size * geo.tile, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Draw the whole maze board: tiles, items, actors, fog and lantern light. */
export function drawWorld(ctx, run, now) {
  const grid = run.level.grid;
  const geo = boardGeometry(grid);
  const { tile } = geo;

  ctx.fillStyle = '#060a16';
  ctx.fillRect(VIEW.boardX - 6, VIEW.boardY - 6, VIEW.boardW + 12, VIEW.boardH + 12);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(VIEW.boardX - 6, VIEW.boardY - 6, VIEW.boardW + 12, VIEW.boardH + 12);

  // Tiles, then a darkness veil per tile by visibility.
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const px = geo.x + x * tile;
      const py = geo.y + y * tile;
      const vis = tileVisibility(run, x, y);
      if (isFloor(grid, x, y)) drawFloorTile(ctx, px, py, tile, x, y);
      else drawWallTile(ctx, grid, px, py, tile, x, y, vis === 2);
      if (vis === 1) {
        ctx.fillStyle = 'rgba(6,10,24,0.36)';
        ctx.fillRect(px, py, tile, tile);
      } else if (vis === 0) {
        ctx.fillStyle = 'rgba(4,7,17,0.76)';
        ctx.fillRect(px, py, tile, tile);
      }
    }
  }

  const centre = (t) => ({ cx: geo.x + (t.x + 0.5) * tile, cy: geo.y + (t.y + 0.5) * tile });
  const seen = (t) => tileVisibility(run, t.x, t.y) > 0;

  for (const trap of run.level.traps) {
    if (seen(trap)) drawTrap(ctx, geo.x + trap.x * tile, geo.y + trap.y * tile, tile, trap.sprung);
  }
  for (const coin of run.level.coins) {
    if (!coin.taken && seen(coin)) {
      const { cx, cy } = centre(coin);
      drawCoin(ctx, cx, cy, tile, coin.phase, now);
    }
  }
  for (const key of run.level.keys) {
    if (!key.taken && (seen(key) || run.knownKeys)) {
      const { cx, cy } = centre(key);
      drawKey(ctx, cx, cy, tile, now);
    }
  }
  // The exit beacon is worth finding: once explored or flared it always shows.
  if (seen(run.level.exit) || run.knownExit) {
    const { cx, cy } = centre(run.level.exit);
    drawExitPortal(ctx, cx, cy, tile, exitUnlocked(run), now);
  }

  // Click-to-move path dots.
  if (run.path.length > 0) {
    ctx.fillStyle = 'rgba(255,233,176,0.85)';
    for (const wp of run.path) {
      ctx.beginPath();
      ctx.arc(geo.x + wp.x * tile, geo.y + wp.y * tile, Math.max(2.5, tile * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lantern light: a warm radial pool, flickering a touch.
  const pcx = geo.x + run.player.x * tile;
  const pcy = geo.y + run.player.y * tile;
  const flicker = 1 + Math.sin(now / 130) * 0.02 + Math.sin(now / 47) * 0.012;
  const light = ctx.createRadialGradient(pcx, pcy, tile * 0.4, pcx, pcy, lightRadius(run) * tile * flicker);
  light.addColorStop(0, run.flareTimer > 0 ? 'rgba(255,220,140,0.34)' : 'rgba(255,190,90,0.30)');
  light.addColorStop(0.55, 'rgba(255,170,70,0.12)');
  light.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = light;
  ctx.fillRect(geo.x, geo.y, geo.w, geo.h);
  if (run.flareTimer > 0) {
    ctx.strokeStyle = 'rgba(255,217,77,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pcx, pcy, lightRadius(run) * tile * 0.98, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawPlayer(ctx, run, pcx, pcy, tile, now);
  drawParticles(ctx, run, geo);

  // Dust motes drifting in the lantern light, and a soft vignette that
  // keeps the eye on the lit corridors.
  ctx.fillStyle = 'rgba(255,233,176,0.5)';
  for (let i = 0; i < 26; i++) {
    const seed = tileHash(i, run.levelIndex, 31);
    const angle = seed * Math.PI * 2 + now / (2600 + seed * 2200);
    const dist = (0.4 + seed * 3.4) * tile;
    const mx = pcx + Math.cos(angle) * dist;
    const my = pcy + Math.sin(angle) * dist * 0.8 + Math.sin(now / 700 + i) * 3;
    ctx.globalAlpha = 0.16 + seed * 0.3;
    ctx.beginPath();
    ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const vignette = ctx.createRadialGradient(
    geo.x + geo.w / 2, geo.y + geo.h / 2, geo.h * 0.42,
    geo.x + geo.w / 2, geo.y + geo.h / 2, geo.h * 0.86,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(2,4,10,0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(geo.x, geo.y, geo.w, geo.h);

  if (run.hurtTimer > 0.55) {
    ctx.fillStyle = `rgba(255,40,60,${(run.hurtTimer - 0.55) * 0.35})`;
    ctx.fillRect(geo.x, geo.y, geo.w, geo.h);
  }
  return geo;
}
