// Heads-up display and screens: the top bar (level, timer, moves, score,
// keys, flares), the side panel (objective, legend, controls) and the
// title / level-clear / win / pause overlays. Big type throughout, so the
// run being timed and counted reads even in a shrunk screenshot.

import { LEVELS, PALETTE, VIEW } from './config.js';
import { exitUnlocked } from './state.js';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function statBlock(ctx, x, label, value, color = PALETTE.ink) {
  ctx.textAlign = 'left';
  ctx.font = '700 14px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText(label, x, 28);
  ctx.font = '900 32px Arial, sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(value, x, 62);
  return ctx.measureText(value).width;
}

/** A little brass key glyph for the HUD key counter. */
function drawKeyGlyph(ctx, cx, cy, got) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.5);
  ctx.strokeStyle = got ? PALETTE.keyGold : '#46587e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-9, 0, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-2, 0);
  ctx.lineTo(16, 0);
  ctx.moveTo(9, 0);
  ctx.lineTo(9, 7);
  ctx.moveTo(16, 0);
  ctx.lineTo(16, 9);
  ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, run) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, VIEW.width, VIEW.hudHeight);
  ctx.fillStyle = PALETTE.lantern;
  ctx.fillRect(0, VIEW.hudHeight - 3, VIEW.width, 3);

  ctx.textAlign = 'left';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.fillText('LANTERN DEEP', 24, 40);
  ctx.font = '700 15px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText(`LEVEL ${run.levelIndex + 1} / ${LEVELS.length} — ${run.level.config.name}`, 24, 64);

  statBlock(ctx, 430, 'TIME', formatTime(run.time), PALETTE.lanternCore);
  statBlock(ctx, 560, 'MOVES', String(run.moves));
  statBlock(ctx, 700, 'SCORE', String(run.score), PALETTE.exitGold);
  statBlock(ctx, 850, 'COINS', String(run.coinsGot));

  ctx.font = '700 14px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('KEYS', 958, 28);
  run.level.keys.forEach((key, i) => drawKeyGlyph(ctx, 978 + i * 38, 48, key.taken));
  ctx.font = '900 24px Arial, sans-serif';
  ctx.fillStyle = exitUnlocked(run) ? PALETTE.exitGreen : PALETTE.ink;
  ctx.fillText(`${run.keysHeld}/${run.level.keys.length}`, 966 + run.level.keys.length * 38, 58);

  ctx.font = '700 14px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('FLARES  (F)', 1162, 28);
  ctx.font = '900 32px Arial, sans-serif';
  ctx.fillStyle = run.flaresLeft > 0 ? PALETTE.lantern : '#46587e';
  ctx.fillText('✦'.repeat(Math.max(0, run.flaresLeft)) || '—', 1162, 62);
}

export function drawSidePanel(ctx, run) {
  const x = VIEW.panelX;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, VIEW.boardY - 6, VIEW.panelW, VIEW.boardH + 12);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, VIEW.boardY - 6, VIEW.panelW, VIEW.boardH + 12);

  ctx.textAlign = 'left';
  ctx.font = '900 21px Arial, sans-serif';
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.fillText('YOUR MAP', x + 16, 124);
  ctx.font = '600 14px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('fills as you explore', x + 132, 124);
}

export function drawObjectiveAndLegend(ctx, run) {
  const x = VIEW.panelX + 16;
  let y = 398;
  ctx.textAlign = 'left';
  ctx.font = '900 17px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('OBJECTIVE', x, y);
  y += 30;
  ctx.font = '800 21px Arial, sans-serif';
  if (exitUnlocked(run)) {
    ctx.fillStyle = PALETTE.exitGreen;
    ctx.fillText('Reach the EXIT portal!', x, y);
    y += 26;
    ctx.font = '600 16px Arial, sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText('Follow the green beacon.', x, y);
  } else {
    ctx.fillStyle = PALETTE.keyGold;
    ctx.fillText(`Find ${run.level.keys.length - run.keysHeld} more brass key(s)`, x, y);
    y += 26;
    ctx.font = '600 16px Arial, sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText('Keys hide in far dead ends.', x, y);
  }

  y += 34;
  ctx.font = '900 17px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('LEGEND', x, y);
  const rows = [
    [PALETTE.exitGreen, 'Exit portal (needs keys)'],
    [PALETTE.keyGold, 'Brass key'],
    [PALETTE.coin, 'Coin  +50'],
    [PALETTE.trap, 'Spike trap  +5s, knockback'],
    [PALETTE.cloak, 'You, with the lantern'],
  ];
  y += 10;
  for (const [color, text] of rows) {
    y += 25;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + 9, y - 6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '600 16px Arial, sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(text, x + 28, y);
  }

  y += 32;
  ctx.font = '900 17px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('CONTROLS', x, y);
  const controls = [
    'WASD / arrows move · click walks',
    'Shift dash · F flare',
    'P pause · R restart · M mute',
  ];
  ctx.font = '600 15.5px Arial, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  for (const line of controls) {
    y += 22;
    ctx.fillText(line, x, y);
  }

  // Dash stamina bar at the panel foot.
  y += 28;
  ctx.font = '700 14px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('DASH STAMINA', x, y);
  ctx.fillStyle = '#1b2747';
  ctx.fillRect(x, y + 8, VIEW.panelW - 32, 10);
  ctx.fillStyle = PALETTE.lantern;
  ctx.fillRect(x, y + 8, (VIEW.panelW - 32) * run.stamina, 10);
}

export function drawMessage(ctx, run) {
  if (run.messageTimer <= 0 || !run.message) return;
  ctx.font = '800 24px Arial, sans-serif';
  const w = ctx.measureText(run.message).width + 44;
  const x = VIEW.boardX + (VIEW.boardW - w) / 2;
  const y = VIEW.boardY + 14;
  ctx.fillStyle = 'rgba(8,12,26,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, 44, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.lantern;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.fillText(run.message, VIEW.boardX + VIEW.boardW / 2, y + 30);
}

function overlayPanel(ctx, w, h) {
  ctx.fillStyle = 'rgba(5,8,18,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = 'rgba(14,21,42,0.96)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.lantern;
  ctx.lineWidth = 3;
  ctx.stroke();
  return { x, y, w, h, cx: VIEW.width / 2 };
}

export function drawTitleScreen(ctx, run, now) {
  const p = overlayPanel(ctx, 760, 520);
  ctx.textAlign = 'center';
  const glow = 0.75 + Math.sin(now / 400) * 0.25;
  ctx.shadowColor = PALETTE.lantern;
  ctx.shadowBlur = 26 * glow;
  ctx.font = '900 74px Georgia, serif';
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.fillText('LANTERN DEEP', p.cx, p.y + 104);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 600 23px Georgia, serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('Three dark mazes. One small light. Find the keys, escape the deep.', p.cx, p.y + 146);

  const lines = [
    ['Explore', 'lantern light; the map fills as you walk'],
    ['Keys', 'brass keys in dead ends unlock the EXIT'],
    ['Danger', 'spike traps cost +5s and knock you back'],
    ['Tools', 'dash (Shift); flare (F) reveals keys + exit'],
    ['Score', 'coins, speed, few moves — timed runs'],
  ];
  let y = p.y + 204;
  for (const [head, body] of lines) {
    ctx.textAlign = 'right';
    ctx.font = '900 21px Arial, sans-serif';
    ctx.fillStyle = PALETTE.lantern;
    ctx.fillText(head, p.cx - 222, y);
    ctx.textAlign = 'left';
    ctx.font = '600 20px Arial, sans-serif';
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(body, p.cx - 202, y);
    y += 40;
  }
  ctx.textAlign = 'center';
  ctx.font = '900 28px Arial, sans-serif';
  ctx.fillStyle = PALETTE.exitGreen;
  ctx.fillText('Press ENTER or click to descend', p.cx, p.y + 452);
  ctx.font = '600 17px Arial, sans-serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('WASD / arrows move · mouse click walks there · P pause · R restart', p.cx, p.y + 486);
}

export function drawLevelClear(ctx, run) {
  const p = overlayPanel(ctx, 620, 420);
  ctx.textAlign = 'center';
  ctx.font = '900 52px Georgia, serif';
  ctx.fillStyle = PALETTE.exitGreen;
  ctx.fillText(`LEVEL ${run.levelIndex + 1} CLEAR!`, p.cx, p.y + 92);
  ctx.font = 'italic 600 21px Georgia, serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText(`${run.level.config.name} is behind you. Deeper still…`, p.cx, p.y + 132);
  drawRunStats(ctx, run, p, false);
  ctx.textAlign = 'center';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.fillText('Press ENTER for the next depth', p.cx, p.y + 374);
}

export function drawWinScreen(ctx, run) {
  const p = overlayPanel(ctx, 680, 470);
  ctx.textAlign = 'center';
  ctx.shadowColor = PALETTE.exitGreen;
  ctx.shadowBlur = 24;
  ctx.font = '900 46px Georgia, serif';
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.fillText('YOU ESCAPED THE DEEP!', p.cx, p.y + 96);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 600 22px Georgia, serif';
  ctx.fillStyle = PALETTE.dimInk;
  ctx.fillText('All three mazes, one lantern, still burning.', p.cx, p.y + 138);
  drawRunStats(ctx, run, p, true);
  ctx.textAlign = 'center';
  ctx.font = '900 26px Arial, sans-serif';
  ctx.fillStyle = PALETTE.exitGreen;
  ctx.fillText('Press ENTER to play again', p.cx, p.y + 424);
}

function drawRunStats(ctx, run, p, total) {
  const rows = total
    ? [
        ['TOTAL TIME', formatTime(run.totalTime)],
        ['TOTAL MOVES', String(run.totalMoves)],
        ['COINS FOUND', String(run.coinsGot)],
        ['FINAL SCORE', String(run.score)],
      ]
    : [
        ['TIME', formatTime(run.time)],
        ['MOVES', String(run.moves)],
        ['LEVEL BONUS', `+${run.levelBonus}`],
        ['SCORE SO FAR', String(run.score)],
      ];
  let y = p.y + 196;
  for (const [label, value] of rows) {
    ctx.textAlign = 'right';
    ctx.font = '700 19px Arial, sans-serif';
    ctx.fillStyle = PALETTE.dimInk;
    ctx.fillText(label, p.cx - 16, y);
    ctx.textAlign = 'left';
    ctx.font = '900 30px Arial, sans-serif';
    ctx.fillStyle = label.includes('SCORE') ? PALETTE.exitGold : PALETTE.ink;
    ctx.fillText(value, p.cx + 16, y + 4);
    y += 48;
  }
}

export function drawPause(ctx) {
  const p = overlayPanel(ctx, 440, 220);
  ctx.textAlign = 'center';
  ctx.font = '900 48px Georgia, serif';
  ctx.fillStyle = PALETTE.lanternCore;
  ctx.fillText('PAUSED', p.cx, p.y + 96);
  ctx.font = '600 20px Arial, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Press P to keep exploring', p.cx, p.y + 146);
}
