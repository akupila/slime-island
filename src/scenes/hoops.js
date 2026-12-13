// Basketball: hold SPACE to power up, let go to shoot. Get more baskets than MAX in 10 shots!
import { input } from '../input.js';
import { byDifficulty } from '../difficulty.js';
import { PLAYER, MAX, drawCharacter } from '../sprites.js';
import { VIEW, drawText } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

const SHOTS = 10;
let MAX_SCORE = 4; // you need more than this to win (set by the difficulty)
const FLOOR = 200;
const RIM_Y = 110;
const GRAVITY = 300;
const ANGLE = (60 * Math.PI) / 180;
const R = 4; // ball size

export function createHoops(game, onFinish) {
  // How hard is it? (Easy / Normal / Hard)
  MAX_SCORE = byDifficulty(game, { easy: 2, normal: 4, hard: 6 });
  const hoop = () => ({ front: VIEW.width - 66, back: VIEW.width - 46, board: VIEW.width - 42 });
  const you = { x: 80, facing: 1, anim: 0 };
  let power = 0, powerDir = 1, charging = false;
  let ball = null;
  let shots = 0, baskets = 0;
  const pops = [];
  let phase = 'countdown';
  let clock = 3.99;
  let time = 0;
  let dialog = null;
  let won = false;

  const speedFor = (p) => 240 + p * 140;

  function shoot() {
    const v = speedFor(power);
    ball = { x: you.x + 4, y: FLOOR - 22, vx: Math.cos(ANGLE) * v, vy: -Math.sin(ANGLE) * v, t: 0, bounces: 0, scored: false };
    shots++;
    power = 0;
  }

  function bounceOff(px, py) {
    const dx = ball.x - px, dy = ball.y - py;
    const d = Math.hypot(dx, dy);
    if (d >= R + 1 || d === 0) return;
    const nx = dx / d, ny = dy / d;
    ball.x = px + nx * (R + 1);
    ball.y = py + ny * (R + 1);
    const vn = ball.vx * nx + ball.vy * ny;
    if (vn < 0) {
      ball.vx -= 1.7 * vn * nx;
      ball.vy -= 1.7 * vn * ny;
    }
  }

  function moveBall(dt) {
    const h = hoop();
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const s = dt / steps;
      const prevX = ball.x, prevY = ball.y;
      ball.vy += GRAVITY * s;
      ball.x += ball.vx * s;
      ball.y += ball.vy * s;
      // Backboard
      if (ball.x + R > h.board && prevX + R <= h.board && ball.y > 74 && ball.y < 120) {
        ball.x = h.board - R;
        ball.vx = -ball.vx * 0.6;
      }
      bounceOff(h.front, RIM_Y);
      bounceOff(h.back, RIM_Y);
      // Through the hoop?
      if (!ball.scored && prevY < RIM_Y && ball.y >= RIM_Y && ball.x > h.front + 1 && ball.x < h.back - 1) {
        ball.scored = true;
        baskets++;
        pops.push({ text: 'SWISH!', x: (h.front + h.back) / 2, y: RIM_Y - 30, t: 0 });
      }
      // Floor
      if (ball.y + R > FLOOR) {
        ball.y = FLOOR - R;
        ball.vy = -ball.vy * 0.55;
        ball.vx *= 0.8;
        ball.bounces++;
      }
    }
    ball.t += dt;
    if (ball.bounces >= 2 || ball.x > VIEW.width + 10 || ball.x < -10 || ball.t > 4) {
      if (!ball.scored) pops.push({ text: 'MISS', x: you.x, y: 120, t: 0 });
      ball = null;
    }
  }

  return {
    update(dt) {
      time += dt;
      for (const p of pops) p.t += dt;

      if (phase === 'countdown') {
        clock -= dt;
        if (clock < 1) phase = 'play';
        return;
      }

      if (phase === 'play') {
        clock -= dt;
        const h = hoop();
        const minX = Math.max(16, h.front - 330);
        const maxX = h.front - 90;

        if (!charging) {
          let dx = 0;
          if (input.left()) dx -= 1;
          if (input.right()) dx += 1;
          you.x = Math.max(minX, Math.min(maxX, you.x + dx * 90 * dt));
          if (dx) you.anim += dt * 14;
        }
        you.x = Math.max(minX, Math.min(maxX, you.x));

        if (!ball) {
          if (input.held('Space')) {
            charging = true;
            power += powerDir * dt * 0.7;
            if (power > 1) { power = 1; powerDir = -1; }
            if (power < 0) { power = 0; powerDir = 1; }
          } else if (charging) {
            charging = false;
            powerDir = 1;
            shoot();
          }
        } else {
          moveBall(dt);
        }

        if (!ball && shots >= SHOTS) {
          phase = 'done';
          won = baskets > MAX_SCORE;
          clock = 0;
        }
        return;
      }

      clock += dt;
      if (!dialog && clock > 1.2) {
        const lines = won
          ? [`${baskets} baskets! You've got skills!`, "You're the new BASKETBALL CHAMPION!", 'Take the HOOPS MEDAL!']
          : [`${baskets} baskets. I got ${MAX_SCORE}... so I still win!`, 'Tip: the farther away you are, the more power you need!', 'Shoot some more hoops with me!'];
        dialog = createDialog('MAX', lines, () => onFinish(won));
      }
      if (dialog) updateDialog(dialog, dt);
    },

    draw(ctx) {
      const h = hoop();
      // Evening sky and city buildings
      const sky = ['#3b2f6b', '#5a3f8a', '#8a4f9e', '#c76b98', '#f29c88'];
      sky.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, i * 26, VIEW.width, 26);
      });
      ctx.fillStyle = '#f29c88';
      ctx.fillRect(0, 130, VIEW.width, 30);
      for (let x = 0, i = 0; x < VIEW.width; x += 26, i++) {
        const bh = 40 + ((i * 37) % 50);
        ctx.fillStyle = '#2b2346';
        ctx.fillRect(x, 160 - bh, 24, bh);
        ctx.fillStyle = '#ffe066';
        for (let wy = 160 - bh + 6; wy < 150; wy += 10) for (let wx = x + 4; wx < x + 20; wx += 8) if ((wx * 7 + wy * 3) % 5 === 0) ctx.fillRect(wx, wy, 3, 4);
      }
      // Fence and court
      ctx.fillStyle = '#5c677d';
      ctx.fillRect(0, 150, VIEW.width, 10);
      ctx.fillStyle = '#c8814a';
      ctx.fillRect(0, 160, VIEW.width, 40);
      ctx.fillStyle = '#b06f3c';
      for (let x = 0; x < VIEW.width; x += 20) ctx.fillRect(x, 160, 1, 40);
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 160, VIEW.width, 1);
      ctx.fillRect(Math.round(h.front - 90), 160, 1, 40);
      ctx.fillStyle = '#7a4a24';
      ctx.fillRect(0, FLOOR, VIEW.width, VIEW.height - FLOOR);

      // Hoop: pole, backboard, rim and net
      ctx.fillStyle = '#495057';
      ctx.fillRect(h.board + 3, 80, 4, FLOOR - 80);
      ctx.fillStyle = '#fff';
      ctx.fillRect(h.board, 74, 4, 46);
      ctx.fillStyle = '#e03131';
      ctx.fillRect(h.board, 98, 1, 12);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(h.front + 2 + i * 2, RIM_Y + 2 + i * 3, 1, 3);
        ctx.fillRect(h.back - 2 - i * 2, RIM_Y + 2 + i * 3, 1, 3);
      }
      ctx.fillRect(h.front + 8, RIM_Y + 13, h.back - h.front - 16, 1);

      drawCharacter(ctx, MAX, h.board - 16, FLOOR, { flip: true, bounce: (Math.sin(time * 4) + 1) / 4, crown: !game.medals.hoops });
      drawCharacter(ctx, PLAYER, you.x, FLOOR, { bounce: Math.abs(Math.sin(you.anim)) / 2 + power * 0.4 });

      // Power meter and aiming dots
      if (charging) {
        ctx.fillStyle = '#1d2b53';
        ctx.fillRect(Math.round(you.x) - 18, FLOOR - 44, 6, 32);
        ctx.fillStyle = power > 0.75 ? '#ff2e4d' : power > 0.4 ? '#ffd43b' : '#2ecc40';
        const ph = Math.round(power * 30);
        ctx.fillRect(Math.round(you.x) - 17, FLOOR - 13 - ph, 4, ph);
        const v = speedFor(power);
        ctx.fillStyle = '#fff';
        for (let t = 0.05; t < 0.35; t += 0.06) {
          const px = you.x + 4 + Math.cos(ANGLE) * v * t;
          const py = FLOOR - 22 - Math.sin(ANGLE) * v * t + (GRAVITY * t * t) / 2;
          ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
        }
      }

      // The ball (or the one you're holding)
      const bx = ball ? ball.x : you.x + 4;
      const by = ball ? ball.y : FLOOR - 22;
      if (!ball && shots >= SHOTS) {
        // no more balls
      } else {
        ctx.fillStyle = '#7a2e00';
        ctx.fillRect(Math.round(bx) - 4, Math.round(by) - 3, 8, 6);
        ctx.fillRect(Math.round(bx) - 3, Math.round(by) - 4, 6, 8);
        ctx.fillStyle = '#ff8c2b';
        ctx.fillRect(Math.round(bx) - 3, Math.round(by) - 3, 6, 6);
        ctx.fillStyle = '#7a2e00';
        ctx.fillRect(Math.round(bx), Math.round(by) - 3, 1, 6);
      }

      // Front of the rim (drawn over the ball so it looks like it goes through)
      ctx.fillStyle = '#ff6a00';
      ctx.fillRect(h.front - 1, RIM_Y - 1, h.back - h.front + 2, 2);

      for (const p of pops) if (p.t < 0.9) drawText(ctx, p.text, p.x, p.y - p.t * 20, { align: 'center', color: p.text === 'MISS' ? '#ccc' : '#ffec27' });

      drawText(ctx, `BASKETS ${baskets}`, 8, 8, { color: baskets > MAX_SCORE ? '#ffec27' : '#fff' });
      drawText(ctx, `SHOT ${Math.min(shots + (ball ? 0 : 1), SHOTS)}/${SHOTS}`, VIEW.width / 2, 8, { align: 'center' });
      drawText(ctx, `MAX ${MAX_SCORE}`, VIEW.width - 8, 8, { align: 'right', color: '#4dabf7' });

      if (phase === 'countdown') drawText(ctx, String(Math.floor(clock)), VIEW.width / 2, 40, { align: 'center', size: 16, color: '#ffec27' });
      else if (phase === 'play' && shots === 0) drawText(ctx, 'HOLD SPACE, LET GO TO SHOOT', VIEW.width / 2, 30, { align: 'center' });
      else if (phase === 'done') drawText(ctx, won ? 'YOU WIN!' : 'MAX WINS...', VIEW.width / 2, 40, { align: 'center', size: 16, color: won ? '#ffec27' : '#ff6b6b' });

      if (dialog) drawDialog(ctx, dialog);
    },
  };
}
