// Paint Battle (2 players): slide around and paint the floor your color.
// When time is up, whoever painted the most wins! Grab a PAINT BUCKET for a big SPLASH.
import { createVsGame, walk, drawPlayer, P1_COLOR, P2_COLOR } from '../versus.js';
import { pixelEllipse, drawText } from '../pixel.js';

const CELL = 8;
const TOP = 32;
const BOTTOM = 232;

export function createPaint(game, onDone) {
  let cols, rows, left, grid, bucket, bucketIn;

  // Paint every square within r squares of (x, y)
  function paint(x, y, r, who) {
    const cx = Math.floor((x - left) / CELL), cy = Math.floor((y - TOP) / CELL);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (i * i + j * j > r * r + r) continue;
      const gx = cx + i, gy = cy + j;
      if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) grid[gy * cols + gx] = who;
    }
  }

  return createVsGame({
    title: 'PAINT BATTLE',
    hint: 'PAINT THE MOST FLOOR! GRAB THE BUCKETS',
    seconds: 45,
    start(s) {
      cols = Math.floor((s.w - 16) / CELL);
      rows = Math.floor((BOTTOM - TOP) / CELL);
      left = Math.floor((s.w - cols * CELL) / 2);
      grid = new Array(cols * rows).fill(0);
      const [a, b] = s.players;
      a.x = left + 30; a.y = (TOP + BOTTOM) / 2;
      b.x = left + cols * CELL - 30; b.y = (TOP + BOTTOM) / 2;
      bucket = null;
      bucketIn = 4;
    },
    update(s, dt) {
      for (const p of s.players) {
        walk(p, 90, dt, { left: left + 6, right: left + cols * CELL - 6, top: TOP + 8, bottom: BOTTOM - 2 });
        paint(p.x, p.y - 3, 1, p.n);
        // Paint bucket = big splash!
        if (bucket && Math.hypot(bucket.x - p.x, bucket.y - p.y) < 12) {
          paint(bucket.x, bucket.y, 5, p.n);
          bucket = null;
          bucketIn = 4 + Math.random() * 3;
        }
      }
      bucketIn -= dt;
      if (!bucket && bucketIn <= 0) {
        bucket = { x: left + 20 + Math.random() * (cols * CELL - 40), y: TOP + 20 + Math.random() * (BOTTOM - TOP - 30) };
      }
      // Score = how many squares are yours
      s.players[0].score = grid.filter((v) => v === 1).length;
      s.players[1].score = grid.filter((v) => v === 2).length;
    },
    draw(ctx, s) {
      ctx.fillStyle = '#2b2b3a';
      ctx.fillRect(0, 0, s.w, s.h);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const v = grid[y * cols + x];
        ctx.fillStyle = v === 1 ? P1_COLOR : v === 2 ? P2_COLOR : (x + y) % 2 ? '#e9e4d8' : '#ddd6c6';
        ctx.fillRect(left + x * CELL, TOP + y * CELL, CELL, CELL);
      }
      if (bucket) {
        const bob = Math.round(Math.sin(s.time * 5) * 2);
        pixelEllipse(ctx, Math.round(bucket.x), Math.round(bucket.y), 6, 2, 'rgba(0,0,0,0.3)');
        ctx.fillStyle = '#495057';
        ctx.fillRect(Math.round(bucket.x) - 5, Math.round(bucket.y) - 11 + bob, 10, 9);
        ctx.fillStyle = ['#ffd43b', '#4dabf7', '#ff6b6b'][Math.floor(s.time * 4) % 3];
        ctx.fillRect(Math.round(bucket.x) - 4, Math.round(bucket.y) - 11 + bob, 8, 3);
        drawText(ctx, '!', Math.round(bucket.x), Math.round(bucket.y) - 22 + bob, { align: 'center', color: '#ffec27' });
      }
      for (const p of [...s.players].sort((a, b) => a.y - b.y)) drawPlayer(ctx, p);
    },
  }, onDone);
}
