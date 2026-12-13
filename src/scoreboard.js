// The team scoreboard. Used outside on Slime Island and inside your team base.
import { drawText } from './pixel.js';
import { ranking } from './teams.js';

export const BOARD_W = 104;
export const BOARD_H = 62;

// (x, y) = top-left corner
export function drawScoreboard(ctx, game, x, y, time) {
  x = Math.round(x);
  y = Math.round(y);
  ctx.fillStyle = '#5e3818';
  ctx.fillRect(x - 2, y - 2, BOARD_W + 4, BOARD_H + 4);
  ctx.fillStyle = '#1d2b53';
  ctx.fillRect(x, y, BOARD_W, BOARD_H);
  drawText(ctx, 'TEAMS', x + BOARD_W / 2, y + 4, { align: 'center', color: '#ffec27', outline: false });
  ranking(game).forEach((t, i) => {
    const ry = y + 16 + i * 11;
    const mine = t.id === game.team;
    if (mine && Math.floor(time * 3) % 2 === 0) drawText(ctx, '>', x + 3, ry, { outline: false });
    ctx.fillStyle = t.color;
    ctx.fillRect(x + 12, ry, 6, 7);
    drawText(ctx, t.name, x + 21, ry, { color: mine ? '#fff' : '#b8c2d6', outline: false });
    drawText(ctx, String(t.score), x + BOARD_W - 4, ry, { align: 'right', color: mine ? '#fff' : '#b8c2d6', outline: false });
  });
}
