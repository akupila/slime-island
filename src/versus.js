// Shared bits for 2-player games (Player 1 = W A S D, Player 2 = arrow keys).
import { playSound } from './music.js';
import { input, P1, P2 } from './input.js';
import { VIEW, drawText } from './pixel.js';
import { PLAYER, PLAYER2, drawCharacter } from './sprites.js';

export const P1_COLOR = '#2ecc40';
export const P2_COLOR = '#ff70c0';

// The end screen: "PLAYER 1 WINS!" and then press SPACE to go back.
export function createVersusEnd(winner, onDone) {
  let t = 0;
  playSound('win');
  return {
    update(dt) {
      t += dt;
      if (t > 1.5 && (input.justPressed('Space') || input.justPressed('Enter'))) onDone();
    },
    draw(ctx) {
      const text = winner === 0 ? "IT'S A TIE!" : `PLAYER ${winner} WINS!`;
      const color = winner === 1 ? '#2ecc40' : winner === 2 ? '#ff70c0' : '#ffec27';
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 90, VIEW.width, 50);
      drawText(ctx, text, VIEW.width / 2, 100, { align: 'center', size: 16, color });
      if (t > 1.5 && Math.floor(t * 2) % 2 === 0) drawText(ctx, 'PRESS SPACE', VIEW.width / 2, 124, { align: 'center' });
    },
  };
}

// The two players. x/y = where their feet are.
export function makePlayers() {
  return [
    { n: 1, keys: P1, sprite: PLAYER, color: P1_COLOR, x: 0, y: 0, vx: 0, vy: 0, score: 0, facing: 1, anim: 0 },
    { n: 2, keys: P2, sprite: PLAYER2, color: P2_COLOR, x: 0, y: 0, vx: 0, vy: 0, score: 0, facing: -1, anim: 0 },
  ];
}

// Which way is this player pushing? (-1, 0 or 1 for x and y)
export function stick(p) {
  let dx = 0, dy = 0;
  if (input.held(p.keys.left)) dx -= 1;
  if (input.held(p.keys.right)) dx += 1;
  if (input.held(p.keys.up)) dy -= 1;
  if (input.held(p.keys.down)) dy += 1;
  return { dx, dy };
}

// Walk around inside a box
export function walk(p, speed, dt, box) {
  const { dx, dy } = stick(p);
  if (dx || dy) {
    const len = Math.hypot(dx, dy);
    p.x = Math.max(box.left, Math.min(box.right, p.x + (dx / len) * speed * dt));
    p.y = Math.max(box.top, Math.min(box.bottom, p.y + (dy / len) * speed * dt));
    if (dx) p.facing = dx;
    p.anim += dt * 14;
  }
}

export function drawPlayer(ctx, p, extra = {}) {
  drawCharacter(ctx, p.sprite, p.x, p.y, { flip: p.facing < 0, bounce: Math.abs(Math.sin(p.anim)) / 2, ...extra });
}

// A whole 2-player game: countdown, then play, then "PLAYER X WINS!".
//   spec.title     - shown at the start
//   spec.hint      - controls, shown at the start
//   spec.seconds   - (optional) the game ends when time runs out; most points wins
//   spec.start(s)  - set things up
//   spec.update(s, dt) - return 1 or 2 (or 0 for a tie) when someone has won
//   spec.draw(ctx, s)
//   spec.showScore - draw P1/P2 scores at the top (default true)
export function createVsGame(spec, onDone) {
  const s = { players: makePlayers(), time: 0, left: spec.seconds || 0, w: VIEW.width, h: VIEW.height };
  spec.start(s);
  let phase = 'countdown';
  let clock = 3.99;
  let end = null;
  const finish = (winner) => {
    phase = 'done';
    end = createVersusEnd(winner, onDone);
  };
  return {
    update(dt) {
      s.time += dt;
      if (phase === 'countdown') {
        // Screen changed size (like going fullscreen)? Set the game up again to fit.
        if (VIEW.width !== s.w) {
          s.w = VIEW.width;
          for (const p of s.players) p.score = 0;
          spec.start(s);
        }
        clock -= dt;
        if (clock < 1) phase = 'play';
        return;
      }
      if (phase === 'play') {
        clock -= dt;
        const winner = spec.update(s, dt);
        if (winner !== undefined) return finish(winner);
        if (spec.seconds) {
          s.left -= dt;
          if (s.left <= 0) {
            const [a, b] = s.players;
            finish(a.score > b.score ? 1 : b.score > a.score ? 2 : 0);
          }
        }
        return;
      }
      end.update(dt);
    },
    draw(ctx) {
      spec.draw(ctx, s);
      const [a, b] = s.players;
      if (spec.showScore !== false) {
        drawText(ctx, `P1 ${a.score}`, 6, 6, { color: P1_COLOR });
        drawText(ctx, `P2 ${b.score}`, VIEW.width - 6, 6, { align: 'right', color: P2_COLOR });
      }
      if (spec.seconds) drawText(ctx, String(Math.max(0, Math.ceil(s.left))), VIEW.width / 2, 6, { align: 'center', color: s.left < 10 ? '#ffec27' : '#fff' });
      if (phase === 'countdown') {
        drawText(ctx, spec.title, VIEW.width / 2, 100, { align: 'center', size: 16, color: '#ffec27' });
        drawText(ctx, spec.hint, VIEW.width / 2, 124, { align: 'center' });
        drawText(ctx, String(Math.floor(clock)), VIEW.width / 2, 146, { align: 'center', size: 16 });
      } else if (phase === 'play' && clock > 0) {
        drawText(ctx, 'GO!', VIEW.width / 2, 110, { align: 'center', size: 16, color: '#2ecc40' });
      }
      if (end) end.draw(ctx);
    },
  };
}
