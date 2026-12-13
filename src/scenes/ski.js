// Skiing: zoom down the mountain! Go between the flags and don't hit the trees. Beat BLIZZ's time!
import { input } from '../input.js';
import { byDifficulty } from '../difficulty.js';
import { PLAYER, BLIZZ, PINE, drawCharacter } from '../sprites.js';
import { VIEW, drawText, drawSprite } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

const COURSE = 3200; // how long the slope is
const SKIER_Y = 70; // where you are on the screen (the mountain moves up past you)
const GATE_GAP = 22; // half the space between two flags
const MISS_PENALTY = 3; // seconds added for missing a gate

function makeCourse(width) {
  const gates = [];
  const trees = [];
  let gx = width / 2;
  for (let y = 300; y < COURSE - 150; y += 200 + Math.random() * 60) {
    gx = Math.max(50, Math.min(width - 50, gx + (Math.random() - 0.5) * 160));
    gates.push({ x: Math.round(gx), y: Math.round(y), done: false });
  }
  for (let y = 110; y < COURSE; y += 26) {
    const x = 10 + Math.random() * (width - 20);
    // No trees right next to a gate
    if (gates.some((g) => Math.abs(g.y - y) < 50 && Math.abs(g.x - x) < GATE_GAP + 26)) continue;
    trees.push({ x: Math.round(x), y: Math.round(y) });
  }
  return { gates, trees };
}

export function createSki(game, onFinish) {
  // How hard is it? (Easy / Normal / Hard)
  const BLIZZ_TIME = byDifficulty(game, { easy: 40, normal: 33, hard: 29 });
  const { gates, trees } = makeCourse(VIEW.width);
  const you = { x: VIEW.width / 2, y: 0, speed: 0, crash: 0, lean: 0 };
  const trail = [];
  const pops = [];
  let timer = 0, penalty = 0;
  let phase = 'countdown';
  let clock = 3.99;
  let time = 0;
  let dialog = null;
  let won = false;

  return {
    update(dt) {
      time += dt;
      for (const p of pops) p.t += dt;

      if (phase === 'countdown') {
        clock -= dt;
        if (clock < 1) phase = 'go';
        return;
      }

      if (phase === 'go') {
        clock -= dt;
        timer += dt;
        you.crash -= dt;

        // Speed: DOWN = faster, UP = brake
        let target = 125;
        if (input.down()) target = 165;
        if (input.up()) target = 80;
        if (you.crash > 0) target = 25;
        you.speed += (target - you.speed) * Math.min(1, dt * 2);
        you.y += you.speed * dt;

        let dx = 0;
        if (input.left()) dx -= 1;
        if (input.right()) dx += 1;
        you.lean = dx;
        if (you.crash <= 0) you.x = Math.max(8, Math.min(VIEW.width - 8, you.x + dx * 110 * dt));

        // Ski tracks in the snow
        trail.push({ x: you.x, y: you.y });
        if (trail.length > 120) trail.shift();

        // Trees!
        for (const t of trees) {
          if (!t.hit && Math.abs(t.x - you.x) < 7 && Math.abs(t.y - you.y) < 6) {
            t.hit = true;
            you.crash = 0.8;
            pops.push({ text: 'CRASH!', t: 0, color: '#ff6b6b' });
          }
        }
        // Gates
        for (const g of gates) {
          if (!g.done && you.y >= g.y) {
            g.done = true;
            g.made = Math.abs(you.x - g.x) < GATE_GAP;
            if (!g.made) {
              penalty += MISS_PENALTY;
              pops.push({ text: `MISSED! +${MISS_PENALTY}`, t: 0, color: '#ff6b6b' });
            } else {
              pops.push({ text: 'NICE!', t: 0, color: '#2ecc40' });
            }
          }
        }

        if (you.y >= COURSE) {
          phase = 'done';
          won = timer + penalty < BLIZZ_TIME;
          clock = 0;
        }
        return;
      }

      clock += dt;
      you.speed = Math.max(0, you.speed - dt * 150);
      you.y += you.speed * dt;
      if (!dialog && clock > 1.2) {
        const total = (timer + penalty).toFixed(1);
        const lines = won
          ? [`${total} seconds! Whoa, you shred like a pro!`, "You're the new SKIING CHAMPION!", 'Take the SKI MEDAL!']
          : [`${total} seconds. My record is ${BLIZZ_TIME}!`, 'Tip: hold DOWN to go faster, and missed flags add 3 seconds!', 'Hit the slopes again!'];
        dialog = createDialog('BLIZZ', lines, () => onFinish(won));
      }
      if (dialog) updateDialog(dialog, dt);
    },

    draw(ctx) {
      const cam = Math.round(you.y - SKIER_Y);
      const sy = (y) => Math.round(y - cam);

      // Snow
      ctx.fillStyle = '#f4f8ff';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#dbe6f5';
      for (let y = -(cam % 20); y < VIEW.height; y += 20) for (let x = (Math.floor((y + cam) / 20) * 13) % 30; x < VIEW.width; x += 30) ctx.fillRect(x, y, 3, 1);

      // Ski tracks
      ctx.fillStyle = '#c4d4ea';
      for (const p of trail) {
        ctx.fillRect(Math.round(p.x) - 3, sy(p.y), 1, 1);
        ctx.fillRect(Math.round(p.x) + 2, sy(p.y), 1, 1);
      }

      // Finish line
      const fy = sy(COURSE);
      if (fy < VIEW.height + 10) {
        for (let x = 0; x < VIEW.width; x += 8) {
          ctx.fillStyle = (x / 8) % 2 ? '#000' : '#fff';
          ctx.fillRect(x, fy, 8, 4);
          ctx.fillStyle = (x / 8) % 2 ? '#fff' : '#000';
          ctx.fillRect(x, fy + 4, 8, 4);
        }
        drawCharacter(ctx, BLIZZ, VIEW.width - 30, fy + 40, { flip: true, crown: !game.medals.ski });
      }

      // Gates (a red flag and a blue flag)
      for (const g of gates) {
        const y = sy(g.y);
        if (y < -20 || y > VIEW.height + 20) continue;
        for (const [side, color] of [[-1, '#e03131'], [1, '#1c7ed6']]) {
          const fx = g.x + side * GATE_GAP;
          ctx.fillStyle = '#495057';
          ctx.fillRect(fx, y - 14, 1, 14);
          ctx.fillStyle = g.done && !g.made ? '#adb5bd' : color;
          ctx.fillRect(fx + 1, y - 14, 6, 5);
        }
      }

      // Trees
      for (const t of trees) {
        const y = sy(t.y);
        if (y < -20 || y > VIEW.height + 20) continue;
        drawSprite(ctx, PINE, t.x, y);
      }

      // You, on skis!
      const y = sy(you.y);
      ctx.fillStyle = '#e03131';
      const tilt = you.lean * 2;
      ctx.fillRect(Math.round(you.x) - 6 + tilt, y - 1, 3, 1);
      ctx.fillRect(Math.round(you.x) + 3 + tilt, y - 1, 3, 1);
      ctx.fillRect(Math.round(you.x) - 5, y, 2, 4);
      ctx.fillRect(Math.round(you.x) + 3, y, 2, 4);
      drawCharacter(ctx, PLAYER, you.x, y, { flip: you.lean < 0, bounce: you.crash > 0 ? Math.abs(Math.sin(time * 20)) : 0 });
      if (you.crash > 0) {
        for (let i = 0; i < 3; i++) {
          const a = time * 8 + (i * Math.PI * 2) / 3;
          ctx.fillStyle = '#ffd43b';
          ctx.fillRect(Math.round(you.x + Math.cos(a) * 10), Math.round(y - 20 + Math.sin(a) * 3), 2, 2);
        }
      }

      const last = pops[pops.length - 1];
      if (last && last.t < 0.8) drawText(ctx, last.text, VIEW.width / 2, 110 - last.t * 10, { align: 'center', color: last.color });

      drawText(ctx, `TIME ${(timer + penalty).toFixed(1)}`, 6, 6, { color: timer + penalty < BLIZZ_TIME ? '#1d2b53' : '#e03131', outline: false });
      drawText(ctx, `BLIZZ ${BLIZZ_TIME}`, VIEW.width - 6, 6, { align: 'right', color: '#1c7ed6', outline: false });

      if (phase === 'countdown') drawText(ctx, String(Math.floor(clock)), VIEW.width / 2, 120, { align: 'center', size: 16, color: '#ffec27' });
      else if (phase === 'go' && clock > 0) drawText(ctx, 'GO!', VIEW.width / 2, 120, { align: 'center', size: 16, color: '#2ecc40' });
      else if (phase === 'go' && timer < 6) drawText(ctx, 'GO BETWEEN THE FLAGS!  DOWN = FASTER', VIEW.width / 2, 140, { align: 'center' });
      else if (phase === 'done') drawText(ctx, won ? 'YOU WIN!' : 'BLIZZ WINS...', VIEW.width / 2, 120, { align: 'center', size: 16, color: won ? '#ffec27' : '#ff6b6b' });

      if (dialog) drawDialog(ctx, dialog);
    },
  };
}
