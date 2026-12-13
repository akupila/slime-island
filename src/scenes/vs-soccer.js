// Slime Soccer (2 players): bump the ball into the other player's goal! First to 5 goals wins.
import { createVsGame, walk, drawPlayer } from '../versus.js';
import { pixelEllipse, drawText } from '../pixel.js';

const TOP = 34;
const BOTTOM = 230;
const GOAL = 34; // half the height of a goal
const TO_WIN = 5;

export function createSoccer(game, onDone) {
  let field, ball, flash;

  function kickOff(s) {
    const [a, b] = s.players;
    a.x = field.left + 40; a.y = field.mid;
    b.x = field.right - 40; b.y = field.mid;
    a.facing = 1; b.facing = -1;
    ball = { x: (field.left + field.right) / 2, y: field.mid, vx: 0, vy: 0, z: 0, vz: 0 };
  }

  return createVsGame({
    title: 'SLIME SOCCER',
    hint: `BUMP THE BALL INTO THE GOAL! FIRST TO ${TO_WIN}`,
    start(s) {
      field = { left: 20, right: s.w - 20, mid: (TOP + BOTTOM) / 2 };
      flash = null;
      kickOff(s);
    },
    update(s, dt) {
      if (flash) {
        // "GOAL!" pause
        flash.t -= dt;
        if (flash.t <= 0) {
          flash = null;
          kickOff(s);
          const best = Math.max(...s.players.map((p) => p.score));
          if (best >= TO_WIN) return s.players[0].score > s.players[1].score ? 1 : 2;
        }
        return;
      }
      for (const p of s.players) {
        walk(p, 95, dt, { left: field.left + 6, right: field.right - 6, top: TOP + 10, bottom: BOTTOM });
        // Bump the ball
        const dx = ball.x - p.x, dy = ball.y - (p.y - 3);
        const d = Math.hypot(dx, dy);
        if (d < 13 && d > 0) {
          ball.vx = (dx / d) * 190;
          ball.vy = (dy / d) * 190;
          ball.vz = 60; // a little hop
          ball.x = p.x + (dx / d) * 13;
          ball.y = p.y - 3 + (dy / d) * 13;
        }
      }
      // The ball rolls and slows down
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.vx *= 1 - dt * 0.9;
      ball.vy *= 1 - dt * 0.9;
      ball.z = Math.max(0, ball.z + ball.vz * dt);
      ball.vz = ball.z > 0 ? ball.vz - 400 * dt : 0;
      if (ball.y < TOP + 4) { ball.y = TOP + 4; ball.vy = Math.abs(ball.vy); }
      if (ball.y > BOTTOM - 2) { ball.y = BOTTOM - 2; ball.vy = -Math.abs(ball.vy); }
      const inGoal = Math.abs(ball.y - field.mid) < GOAL;
      if (ball.x < field.left) {
        if (inGoal) { s.players[1].score++; flash = { t: 1.5, who: 2 }; }
        else { ball.x = field.left; ball.vx = Math.abs(ball.vx); }
      }
      if (ball.x > field.right) {
        if (inGoal) { s.players[0].score++; flash = { t: 1.5, who: 1 }; }
        else { ball.x = field.right; ball.vx = -Math.abs(ball.vx); }
      }
    },
    draw(ctx, s) {
      // Grass with stripes
      ctx.fillStyle = '#1e5f2a';
      ctx.fillRect(0, 0, s.w, s.h);
      for (let x = field.left; x < field.right; x += 32) {
        ctx.fillStyle = (x - field.left) % 64 ? '#3fa34d' : '#48b356';
        ctx.fillRect(x, TOP, Math.min(32, field.right - x), BOTTOM - TOP);
      }
      // Lines
      ctx.fillStyle = '#fff';
      ctx.fillRect(field.left, TOP, field.right - field.left, 1);
      ctx.fillRect(field.left, BOTTOM, field.right - field.left, 1);
      ctx.fillRect(Math.round((field.left + field.right) / 2), TOP, 1, BOTTOM - TOP);
      // Goals (P1 defends the left one, P2 the right one)
      for (const [x, color] of [[field.left - 12, '#2ecc40'], [field.right, '#ff70c0']]) {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.fillRect(x, Math.round(field.mid - GOAL), 12, GOAL * 2);
        ctx.fillStyle = color;
        ctx.fillRect(x, Math.round(field.mid - GOAL) - 2, 12, 2);
        ctx.fillRect(x, Math.round(field.mid + GOAL), 12, 2);
      }
      // Ball and players, back to front
      const things = [...s.players.map((p) => ({ y: p.y, draw: () => drawPlayer(ctx, p) })), {
        y: ball.y,
        draw: () => {
          pixelEllipse(ctx, Math.round(ball.x), Math.round(ball.y), 4, 2, 'rgba(0,0,0,0.3)');
          const by = Math.round(ball.y - 4 - ball.z);
          pixelEllipse(ctx, Math.round(ball.x), by, 4, 4, '#222');
          pixelEllipse(ctx, Math.round(ball.x), by, 3, 3, '#fff');
          ctx.fillStyle = '#222';
          ctx.fillRect(Math.round(ball.x) - 1, by - 1, 2, 2);
        },
      }].sort((a, b) => a.y - b.y);
      for (const t of things) t.draw();
      if (flash) drawText(ctx, 'GOAL!!!', s.w / 2, 100, { align: 'center', size: 16, color: flash.who === 1 ? '#2ecc40' : '#ff70c0' });
    },
  }, onDone);
}
