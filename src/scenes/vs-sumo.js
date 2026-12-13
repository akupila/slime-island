// Slime Sumo (2 players): you're on slippery ice! Bump the other blob off the edge.
// Win 3 rounds to win the game.
import { createVsGame, stick, drawPlayer } from '../versus.js';
import { pixelEllipse, drawText } from '../pixel.js';

const TO_WIN = 3;
const PUSH = 260; // how fast you speed up
const SLIDE = 1.6; // how slippery the ice is (smaller = more slippery)

export function createSumo(game, onDone) {
  let ring, pause, falling;

  function newRound(s) {
    const [a, b] = s.players;
    Object.assign(a, { x: ring.x - 45, y: ring.y, vx: 0, vy: 0, facing: 1, fall: 0 });
    Object.assign(b, { x: ring.x + 45, y: ring.y, vx: 0, vy: 0, facing: -1, fall: 0 });
    falling = null;
  }
  // Is (x, y) still on the ice?
  const onIce = (x, y) => Math.hypot((x - ring.x) / ring.rx, (y - ring.y) / ring.ry) < 1;

  return createVsGame({
    title: 'SLIME SUMO',
    hint: `PUSH THE OTHER BLOB OFF! WIN ${TO_WIN} ROUNDS`,
    start(s) {
      ring = { x: s.w / 2, y: 140, rx: Math.min(120, s.w / 2 - 30), ry: 70 };
      pause = 0;
      newRound(s);
    },
    update(s, dt) {
      const [a, b] = s.players;
      if (falling) {
        // Someone fell off! Wait a moment, then next round
        falling.fall += dt;
        pause -= dt;
        if (pause <= 0) {
          if (a.score >= TO_WIN || b.score >= TO_WIN) return a.score > b.score ? 1 : 2;
          newRound(s);
        }
        return;
      }
      for (const p of s.players) {
        const { dx, dy } = stick(p);
        p.vx += dx * PUSH * dt;
        p.vy += dy * PUSH * dt;
        p.vx *= 1 - dt * SLIDE;
        p.vy *= 1 - dt * SLIDE;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (dx) p.facing = dx;
        if (dx || dy) p.anim += dt * 14;
      }
      // BUMP! The faster blob pushes the other one away
      const dx = b.x - a.x, dy = (b.y - a.y) * 1.6;
      const d = Math.hypot(dx, dy);
      if (d < 16 && d > 0) {
        const nx = dx / d, ny = dy / d;
        const hit = Math.max(40, ((a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 1.3);
        a.vx -= nx * hit; a.vy -= ny * hit * 0.6;
        b.vx += nx * hit; b.vy += ny * hit * 0.6;
        a.x -= nx * (16 - d) / 2; b.x += nx * (16 - d) / 2;
        s.bonk = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 20, t: 0.4 };
      }
      if (s.bonk) s.bonk.t -= dt;
      // Fell off?
      for (const p of s.players) {
        if (!onIce(p.x, p.y)) {
          falling = p;
          p.fall = 0;
          s.players[p.n === 1 ? 1 : 0].score++;
          pause = 1.6;
          return;
        }
      }
    },
    draw(ctx, s) {
      // Water all around
      ctx.fillStyle = '#1c5d99';
      ctx.fillRect(0, 0, s.w, s.h);
      ctx.fillStyle = '#3a86c8';
      for (let y = 8; y < s.h; y += 16) for (let x = ((y * 7) % 24) + Math.round(Math.sin(s.time + y) * 4); x < s.w; x += 24) ctx.fillRect(x, y, 6, 1);
      // The ice ring
      pixelEllipse(ctx, ring.x, ring.y + 6, ring.rx, ring.ry, '#8fb8d8');
      pixelEllipse(ctx, ring.x, ring.y, ring.rx, ring.ry, '#e7f5ff');
      pixelEllipse(ctx, ring.x, ring.y, ring.rx - 8, ring.ry - 6, '#d0ebff');
      pixelEllipse(ctx, ring.x - ring.rx / 3, ring.y - ring.ry / 3, 14, 3, '#fff');
      pixelEllipse(ctx, ring.x, ring.y, 20, 10, '#a5d8ff');
      for (const p of [...s.players].sort((a, b) => a.y - b.y)) {
        if (p === falling) {
          // Sinking into the water... SPLASH!
          if (p.fall < 0.5) drawPlayer(ctx, p, { hop: -p.fall * 30 });
          pixelEllipse(ctx, Math.round(p.x), Math.round(p.y), 10 + p.fall * 8, 3, '#fff');
        } else drawPlayer(ctx, p);
      }
      if (s.bonk && s.bonk.t > 0) drawText(ctx, 'BONK!', s.bonk.x, s.bonk.y, { align: 'center', color: '#ffec27' });
      if (falling) drawText(ctx, 'SPLASH!', s.w / 2, 40, { align: 'center', size: 16, color: '#fff' });
    },
  }, onDone);
}
