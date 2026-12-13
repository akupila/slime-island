// Snowball Fight: you vs FROSTY! Hit Frosty 7 times before Frosty hits you 7 times.
import { input, P1, P2 } from '../input.js';
import { createVersusEnd } from '../versus.js';
import { byDifficulty } from '../difficulty.js';
import { PLAYER, PLAYER2, FROSTY, drawCharacter } from '../sprites.js';
import { VIEW, drawText } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

const TO_WIN = 7;
let THROW_WAIT = 0.9; // how long Frosty waits between throws (set by the difficulty)
const YOUR_Y = 212;
const FROSTY_Y = 72;

// versus = true: 2 players! Player 2 (arrow keys) is at the top instead of Frosty.
export function createSnowball(game, onFinish, versus = false) {
  // How hard is it? (Easy / Normal / Hard)
  THROW_WAIT = byDifficulty(game, { easy: 1.6, normal: 0.9, hard: 0.5 });
  const you = { x: VIEW.width / 2, frozen: 0, cooldown: 0, facing: 1, anim: 0, score: 0 };
  const frosty = { x: VIEW.width / 2, frozen: 0, target: VIEW.width / 2, throwIn: 1.5, score: 0, anim: 0 };
  const balls = [];
  const pops = [];
  let phase = 'countdown';
  let clock = 3.99;
  let time = 0;
  let dialog = null;
  let won = false;
  let versusEnd = null;

  const hits = (ball, x, y) => Math.abs(ball.x - x) < 10 && Math.abs(ball.y - (y - 7)) < 9;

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
        // You
        you.frozen -= dt;
        you.cooldown -= dt;
        if (you.frozen <= 0) {
          let dx = 0;
          if (versus ? input.held(P1.left) : input.left()) dx -= 1;
          if (versus ? input.held(P1.right) : input.right()) dx += 1;
          you.x = Math.max(16, Math.min(VIEW.width - 16, you.x + dx * 110 * dt));
          if (dx) {
            you.facing = dx;
            you.anim += dt * 14;
          }
          if ((versus ? input.justPressed(P1.up) : input.justPressed('Space')) && you.cooldown <= 0) {
            balls.push({ x: you.x, y: YOUR_Y - 14, vy: -230, from: 'you' });
            you.cooldown = 0.4;
          }
        }

        // Player 2 (in 2-player mode)
        frosty.frozen -= dt;
        frosty.throwIn -= dt;
        if (versus && frosty.frozen <= 0) {
          let dx = 0;
          if (input.held(P2.left)) dx -= 1;
          if (input.held(P2.right)) dx += 1;
          frosty.x = Math.max(16, Math.min(VIEW.width - 16, frosty.x + dx * 110 * dt));
          if (dx) frosty.anim += dt * 14;
          if (input.justPressed(P2.down) && frosty.throwIn <= 0) {
            balls.push({ x: frosty.x, y: FROSTY_Y, vy: 230, from: 'frosty' });
            frosty.throwIn = 0.4;
          }
        }
        // Frosty runs around, tries to line up with you, and sometimes dodges
        if (!versus && frosty.frozen <= 0) {
          if (Math.abs(frosty.x - frosty.target) < 3) {
            frosty.target = Math.random() < 0.6 ? you.x + (Math.random() - 0.5) * 40 : 20 + Math.random() * (VIEW.width - 40);
          }
          for (const b of balls) {
            if (b.from === 'you' && !b.checked && b.y < FROSTY_Y + 60) {
              b.checked = true;
              if (Math.abs(b.x - frosty.x) < 14 && Math.random() < 0.4) frosty.target = frosty.x + (b.x < frosty.x ? 40 : -40);
            }
          }
          frosty.target = Math.max(16, Math.min(VIEW.width - 16, frosty.target));
          const step = Math.sign(frosty.target - frosty.x) * 75 * dt;
          frosty.x += Math.abs(step) > Math.abs(frosty.target - frosty.x) ? frosty.target - frosty.x : step;
          frosty.anim += dt * 12;
          if (frosty.throwIn <= 0 && Math.abs(frosty.x - you.x) < 24) {
            balls.push({ x: frosty.x, y: FROSTY_Y, vy: 170, from: 'frosty' });
            frosty.throwIn = THROW_WAIT + Math.random() * 0.8;
          }
        }

        // Snowballs flying
        for (const b of balls) {
          b.y += b.vy * dt;
          if (b.from === 'you' && frosty.frozen <= 0 && hits(b, frosty.x, FROSTY_Y)) {
            b.gone = true;
            you.score++;
            frosty.frozen = 0.8;
            pops.push({ text: 'HIT!', x: frosty.x, y: FROSTY_Y - 30, t: 0 });
          }
          if (b.from === 'frosty' && you.frozen <= 0 && hits(b, you.x, YOUR_Y)) {
            b.gone = true;
            frosty.score++;
            you.frozen = 0.9;
            pops.push({ text: 'BRRR!', x: you.x, y: YOUR_Y - 30, t: 0 });
          }
          if (b.y < -10 || b.y > 250) b.gone = true;
        }
        for (let i = balls.length - 1; i >= 0; i--) if (balls[i].gone) balls.splice(i, 1);

        if (you.score >= TO_WIN || frosty.score >= TO_WIN) {
          phase = 'done';
          won = you.score >= TO_WIN;
          clock = 0;
        }
        return;
      }

      // phase === 'done'
      clock += dt;
      if (versus) {
        if (!versusEnd) versusEnd = createVersusEnd(you.score >= TO_WIN ? 1 : 2, () => onFinish(false));
        versusEnd.update(dt);
        return;
      }
      if (!dialog && clock > 1.2) {
        const lines = won
          ? ['Brrr... you got me good!', "You're the new SNOWBALL CHAMPION!", 'Take the SNOW MEDAL!']
          : ['Ha! Snow way you can beat me!', 'Tip: keep moving so my snowballs miss you!', 'Come back for a rematch!'];
        dialog = createDialog('FROSTY', lines, () => onFinish(won));
      }
      if (dialog) updateDialog(dialog, dt);
    },

    draw(ctx) {
      // Snowy field
      ctx.fillStyle = '#eef5ff';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#d3e3f5';
      for (let y = 4; y < VIEW.height; y += 12) for (let x = (y * 7) % 20; x < VIEW.width; x += 20) ctx.fillRect(x, y, 2, 1);
      // Middle line made of little snow piles
      ctx.fillStyle = '#c4d8ee';
      for (let x = 4; x < VIEW.width; x += 16) ctx.fillRect(x, 142, 10, 3);
      // Pine trees on the sides
      ctx.fillStyle = '#1f6b45';
      for (const tx of [6, VIEW.width - 14]) for (let ty = 30; ty < 230; ty += 40) {
        ctx.fillRect(tx + 3, ty, 2, 2);
        ctx.fillRect(tx + 1, ty + 2, 6, 3);
        ctx.fillRect(tx, ty + 5, 8, 3);
      }

      drawCharacter(ctx, versus ? PLAYER2 : FROSTY, frosty.x, FROSTY_Y, { bounce: frosty.frozen > 0 ? 0 : Math.abs(Math.sin(frosty.anim)) / 2, crown: !versus && !game.medals.snow });
      drawCharacter(ctx, PLAYER, you.x, YOUR_Y, { flip: you.facing < 0, bounce: you.frozen > 0 ? 0 : Math.abs(Math.sin(you.anim)) / 2 });

      // Frozen in an ice block!
      ctx.fillStyle = 'rgba(150,210,255,0.55)';
      if (frosty.frozen > 0) ctx.fillRect(Math.round(frosty.x - 11), FROSTY_Y - 18, 22, 19);
      if (you.frozen > 0) ctx.fillRect(Math.round(you.x - 11), YOUR_Y - 18, 22, 19);

      for (const b of balls) {
        ctx.fillStyle = '#7f9bb8';
        ctx.fillRect(Math.round(b.x) - 2, Math.round(b.y) - 1, 5, 4);
        ctx.fillStyle = '#fff';
        ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 2, 3, 4);
      }
      for (const p of pops) if (p.t < 0.8) drawText(ctx, p.text, p.x, p.y - p.t * 20, { align: 'center', color: '#29adff' });

      drawText(ctx, `${versus ? 'P1' : 'YOU'} ${you.score}`, 8, 8, { color: '#2ecc40' });
      drawText(ctx, `${versus ? 'P2' : 'FROSTY'} ${frosty.score}`, VIEW.width - 8, 8, { align: 'right', color: versus ? '#ff70c0' : '#e63946' });
      drawText(ctx, `FIRST TO ${TO_WIN}`, VIEW.width / 2, 8, { align: 'center', color: '#ccc' });

      if (phase === 'countdown') drawText(ctx, String(Math.floor(clock)), VIEW.width / 2, 110, { align: 'center', size: 16, color: '#ffec27' });
      else if (phase === 'play' && clock > 0) drawText(ctx, 'GO!', VIEW.width / 2, 110, { align: 'center', size: 16, color: '#2ecc40' });
      else if (phase === 'play' && clock > -4) drawText(ctx, versus ? 'P1: A D + W   P2: LEFT RIGHT + DOWN' : 'ARROWS = MOVE  SPACE = THROW', VIEW.width / 2, 120, { align: 'center' });
      else if (phase === 'done' && !versus) drawText(ctx, won ? 'YOU WIN!' : 'FROSTY WINS...', VIEW.width / 2, 110, { align: 'center', size: 16, color: won ? '#ffec27' : '#e63946' });

      if (dialog) drawDialog(ctx, dialog);
      if (versusEnd) versusEnd.draw(ctx);
    },
  };
}
