// Lava Dodge: lava balls fall from the volcano. Dodge them longer than EMBER!
import { input } from '../input.js';
import { byDifficulty } from '../difficulty.js';
import { PLAYER, EMBER, drawCharacter } from '../sprites.js';
import { VIEW, drawText, pixelEllipse } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

let EMBER_RECORD = 30; // seconds (set by the difficulty)
const FALL_TIME = 1.1; // how long you see the shadow before the lava lands
const TOP = 44;
const BOTTOM = 226;

export function createLava(game, onFinish) {
  // How hard is it? (Easy / Normal / Hard)
  EMBER_RECORD = byDifficulty(game, { easy: 20, normal: 30, hard: 40 });
  const you = { x: VIEW.width / 2, y: 150, facing: 1, anim: 0, hearts: 3, safe: 0 };
  const lava = []; // falling lava balls
  const splats = [];
  let spawnIn = 1;
  let phase = 'countdown';
  let clock = 3.99;
  let survived = 0;
  let time = 0;
  let dialog = null;
  let won = false;

  const left = 16;
  const right = () => VIEW.width - 16;

  return {
    update(dt) {
      time += dt;
      for (const s of splats) s.t += dt;

      if (phase === 'countdown') {
        clock -= dt;
        if (clock < 1) phase = 'play';
        return;
      }

      if (phase === 'play') {
        clock -= dt;
        survived += dt;
        you.safe -= dt;

        let dx = 0, dy = 0;
        if (input.left()) dx -= 1;
        if (input.right()) dx += 1;
        if (input.up()) dy -= 1;
        if (input.down()) dy += 1;
        if (dx || dy) {
          const len = Math.hypot(dx, dy);
          you.x = Math.max(left + 8, Math.min(right() - 8, you.x + (dx / len) * 100 * dt));
          you.y = Math.max(TOP + 14, Math.min(BOTTOM, you.y + (dy / len) * 100 * dt));
          if (dx) you.facing = dx;
          you.anim += dt * 14;
        }

        // More and more lava as time goes on
        spawnIn -= dt;
        if (spawnIn <= 0) {
          const aimAtYou = Math.random() < 0.5;
          lava.push({
            x: aimAtYou ? you.x + (Math.random() - 0.5) * 50 : left + 10 + Math.random() * (right() - left - 20),
            y: aimAtYou ? you.y + (Math.random() - 0.5) * 30 : TOP + 14 + Math.random() * (BOTTOM - TOP - 14),
            t: 0,
          });
          spawnIn = Math.max(0.25, 1.0 - survived * 0.025);
        }

        for (const l of lava) {
          l.t += dt;
          if (l.t >= FALL_TIME && !l.landed) {
            l.landed = true;
            splats.push({ x: l.x, y: l.y, t: 0 });
            const hit = Math.hypot((you.x - l.x) / 14, (you.y - l.y) / 8) < 1;
            if (hit && you.safe <= 0) {
              you.hearts--;
              you.safe = 1.2;
              splats.push({ x: you.x, y: you.y - 30, t: 0, text: 'HOT HOT HOT!' });
            }
          }
        }
        for (let i = lava.length - 1; i >= 0; i--) if (lava[i].landed) lava.splice(i, 1);

        if (you.hearts <= 0 || survived >= 60) {
          phase = 'done';
          won = survived > EMBER_RECORD;
          clock = 0;
        }
        return;
      }

      clock += dt;
      if (!dialog && clock > 1.2) {
        const s = survived.toFixed(1);
        const lines = won
          ? [`${s} seconds?! That's longer than me!`, "You're the new LAVA DODGE CHAMPION!", 'Take the LAVA MEDAL!']
          : [`${s} seconds. My record is ${EMBER_RECORD} seconds!`, 'Tip: watch the red shadows. That is where the lava lands!', 'Try again!'];
        dialog = createDialog('EMBER', lines, () => onFinish(won));
      }
      if (dialog) updateDialog(dialog, dt);
    },

    draw(ctx) {
      // Dark rocky ground with a lava border
      ctx.fillStyle = '#ff6a00';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#ffa94d';
      for (let x = 0; x < VIEW.width; x += 8) ctx.fillRect(x, Math.round(TOP - 8 + Math.sin(time * 3 + x) * 2), 4, 2);
      ctx.fillStyle = '#2e1a12';
      ctx.fillRect(left - 2, TOP - 2, right() - left + 4, BOTTOM - TOP + 12);
      ctx.fillStyle = '#5a3a2e';
      ctx.fillRect(left, TOP, right() - left, BOTTOM - TOP + 8);
      ctx.fillStyle = '#4a2e24';
      for (let y = TOP + 6; y < BOTTOM; y += 14) for (let x = left + ((y * 3) % 18); x < right(); x += 18) ctx.fillRect(x, y, 3, 2);

      // Red shadows where lava will land
      for (const l of lava) {
        const grow = l.t / FALL_TIME;
        const blink = Math.floor(time * 10) % 2 === 0;
        pixelEllipse(ctx, l.x, l.y, Math.round(4 + grow * 10), Math.round(2 + grow * 5), blink ? 'rgba(255,40,40,0.6)' : 'rgba(255,40,40,0.35)');
      }
      // Cooling lava splats
      for (const s of splats) {
        if (s.text || s.t > 1.5) continue;
        pixelEllipse(ctx, s.x, s.y, 12, 6, s.t < 0.6 ? '#ff6a00' : '#8a3a1a');
        pixelEllipse(ctx, s.x, s.y, 6, 3, s.t < 0.6 ? '#ffd43b' : '#6a2a10');
      }

      if (you.safe <= 0 || Math.floor(time * 12) % 2 === 0) {
        drawCharacter(ctx, PLAYER, you.x, you.y, { flip: you.facing < 0, bounce: Math.abs(Math.sin(you.anim)) / 2 });
      }

      // Falling lava balls
      for (const l of lava) {
        const h = Math.round((1 - l.t / FALL_TIME) * 220);
        const y = Math.round(l.y - h);
        ctx.fillStyle = '#6a1b00';
        ctx.fillRect(Math.round(l.x) - 4, y - 4, 8, 8);
        ctx.fillStyle = '#ff6a00';
        ctx.fillRect(Math.round(l.x) - 3, y - 3, 6, 6);
        ctx.fillStyle = '#ffd43b';
        ctx.fillRect(Math.round(l.x) - 2, y - 2, 3, 3);
      }

      for (const s of splats) if (s.text && s.t < 0.8) drawText(ctx, s.text, s.x, s.y - s.t * 20, { align: 'center', color: '#ffd43b' });

      // Ember watches from the corner
      drawCharacter(ctx, EMBER, VIEW.width - 30, TOP + 18, { flip: true, bounce: (Math.sin(time * 4) + 1) / 4, crown: !game.medals.lava });

      // Hearts and timer
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < you.hearts ? '#ff2e4d' : '#444';
        const hx = 8 + i * 12;
        ctx.fillRect(hx, 10, 3, 2);
        ctx.fillRect(hx + 4, 10, 3, 2);
        ctx.fillRect(hx, 12, 7, 2);
        ctx.fillRect(hx + 1, 14, 5, 1);
        ctx.fillRect(hx + 2, 15, 3, 1);
        ctx.fillRect(hx + 3, 16, 1, 1);
      }
      drawText(ctx, `TIME ${survived.toFixed(1)}`, VIEW.width / 2, 8, { align: 'center', color: survived > EMBER_RECORD ? '#ffec27' : '#fff' });
      drawText(ctx, `EMBER ${EMBER_RECORD}`, VIEW.width - 8, 8, { align: 'right', color: '#ccc' });

      if (phase === 'countdown') drawText(ctx, String(Math.floor(clock)), VIEW.width / 2, 110, { align: 'center', size: 16, color: '#ffec27' });
      else if (phase === 'play' && clock > 0) drawText(ctx, 'DODGE!', VIEW.width / 2, 110, { align: 'center', size: 16, color: '#ffec27' });
      else if (phase === 'done') drawText(ctx, won ? 'NEW RECORD!' : 'OUCH...', VIEW.width / 2, 110, { align: 'center', size: 16, color: won ? '#ffec27' : '#ff6b6b' });

      if (dialog) drawDialog(ctx, dialog);
    },
  };
}
