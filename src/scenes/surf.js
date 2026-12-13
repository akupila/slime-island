// Surfing: jump off the waves, spin in the air, and land flips for points. Beat COCO's score!
import { input } from '../input.js';
import { byDifficulty } from '../difficulty.js';
import { PLAYER, COCO, drawCharacter } from '../sprites.js';
import { VIEW, drawText } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

let COCO_SCORE = 1000; // set by the difficulty
const TIME = 40;
const YOUR_X = 100;
const SPIN = 7.5; // how fast you spin

export function createSurf(game, onFinish) {
  // How hard is it? (Easy / Normal / Hard)
  COCO_SCORE = byDifficulty(game, { easy: 600, normal: 1000, hard: 1500 });
  const you = { y: 0, vy: 0, air: false, angle: 0, spun: 0, wipeout: 0 };
  const shells = [];
  const pops = [];
  let scroll = 0;
  let score = 0;
  let left = TIME;
  let phase = 'countdown';
  let clock = 3.99;
  let time = 0;
  let shellIn = 1;
  let dialog = null;
  let won = false;

  // How high the wave is at a spot on the screen
  const wave = (sx) => 165 + Math.sin((sx + scroll) * 0.025 + time * 1.5) * 10 + Math.sin((sx + scroll) * 0.06) * 4;

  function land() {
    const a = Math.atan2(Math.sin(you.angle), Math.cos(you.angle)); // -PI..PI
    const flips = Math.round(you.spun / (Math.PI * 2));
    if (Math.abs(a) < 0.7) {
      const points = flips > 0 ? flips * 100 : 10;
      score += points;
      pops.push({ text: flips > 1 ? `${flips}X FLIP! +${points}` : flips === 1 ? `FLIP! +${points}` : `+${points}`, t: 0 });
    } else {
      you.wipeout = 1.2;
      pops.push({ text: 'WIPEOUT!', t: 0 });
    }
    you.air = false;
    you.angle = 0;
    you.spun = 0;
  }

  return {
    update(dt) {
      time += dt;
      scroll += 90 * dt;
      for (const p of pops) p.t += dt;

      if (phase === 'countdown') {
        clock -= dt;
        you.y = wave(YOUR_X);
        if (clock < 1) phase = 'play';
        return;
      }

      if (phase === 'play') {
        clock -= dt;
        left -= dt;
        you.wipeout -= dt;
        const surface = wave(YOUR_X);

        if (!you.air) {
          you.y = surface;
          if (you.wipeout <= 0 && (input.justPressed('Space') || input.justPressed('ArrowUp') || input.justPressed('KeyW'))) {
            you.air = true;
            you.vy = -320;
          }
        } else {
          you.vy += 600 * dt;
          you.y += you.vy * dt;
          let spin = 0;
          if (input.left()) spin -= 1;
          if (input.right()) spin += 1;
          you.angle += spin * SPIN * dt;
          you.spun += Math.abs(spin) * SPIN * dt;
          if (you.y >= surface && you.vy > 0) land();
        }

        // Seashells to grab in the air
        shellIn -= dt;
        if (shellIn <= 0) {
          shells.push({ x: VIEW.width + 10, y: 80 + Math.random() * 60 });
          shellIn = 1.5 + Math.random() * 1.5;
        }
        for (const s of shells) {
          s.x -= 90 * dt;
          if (!s.got && Math.abs(s.x - YOUR_X) < 12 && Math.abs(s.y - (you.y - 8)) < 14) {
            s.got = true;
            score += 25;
            pops.push({ text: 'SHELL +25', t: 0 });
          }
        }
        for (let i = shells.length - 1; i >= 0; i--) if (shells[i].got || shells[i].x < -10) shells.splice(i, 1);

        if (left <= 0) {
          if (you.air) land();
          phase = 'done';
          won = score > COCO_SCORE;
          clock = 0;
        }
        return;
      }

      clock += dt;
      if (!you.air) you.y = wave(YOUR_X);
      if (!dialog && clock > 1.2) {
        const lines = won
          ? [`${score} points?! Totally gnarly!`, "You're the new SURFING CHAMPION!", 'Take the SURF MEDAL!']
          : [`${score} points. My best is ${COCO_SCORE}!`, 'Tip: jump, hold LEFT or RIGHT to spin, and let go when you are upright!', 'Catch another wave!'];
        dialog = createDialog('COCO', lines, () => onFinish(won));
      }
      if (dialog) updateDialog(dialog, dt);
    },

    draw(ctx) {
      // Sky
      const sky = ['#4cc9f0', '#72d6f5', '#9ee3f8', '#c7f0fb'];
      sky.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, i * 30, VIEW.width, 30);
      });
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(VIEW.width - 60, 20, 20, 20);
      // An island far away
      ctx.fillStyle = '#ffe8a3';
      const ix = Math.round(((200 - scroll * 0.1) % (VIEW.width + 100) + VIEW.width + 100) % (VIEW.width + 100)) - 50;
      ctx.fillRect(ix, 116, 50, 4);
      ctx.fillStyle = '#2fbf4a';
      ctx.fillRect(ix + 10, 110, 30, 6);
      // Far sea
      ctx.fillStyle = '#1b98b5';
      ctx.fillRect(0, 120, VIEW.width, 120);

      // Seashells
      for (const s of shells) {
        ctx.fillStyle = '#ff8fab';
        ctx.fillRect(Math.round(s.x) - 3, Math.round(s.y) - 2, 7, 4);
        ctx.fillStyle = '#ffd6e0';
        ctx.fillRect(Math.round(s.x) - 2, Math.round(s.y) - 3, 5, 1);
        ctx.fillRect(Math.round(s.x), Math.round(s.y) - 2, 1, 4);
      }

      // You on your surfboard (rotated when you spin)
      ctx.save();
      ctx.translate(YOUR_X, Math.round(you.y));
      ctx.rotate(you.wipeout > 0 ? Math.PI : you.angle);
      ctx.fillStyle = '#7a2e00';
      ctx.fillRect(-15, -3, 30, 4);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(-14, -3, 28, 3);
      ctx.fillStyle = '#fff';
      ctx.fillRect(-14, -2, 28, 1);
      ctx.drawImage(PLAYER, -8, -16);
      ctx.restore();

      // The big wave in front
      for (let x = 0; x < VIEW.width; x += 2) {
        const y = Math.round(wave(x)) + 2;
        ctx.fillStyle = '#22b8c9';
        ctx.fillRect(x, y, 2, VIEW.height - y);
        ctx.fillStyle = '#e6fbff';
        ctx.fillRect(x, y, 2, 2);
        ctx.fillStyle = '#6fe0e8';
        ctx.fillRect(x, y + 2, 2, 2);
      }

      // Coco watches from a floating ring
      drawCharacter(ctx, COCO, VIEW.width - 30, Math.round(wave(VIEW.width - 30)) + 4, { flip: true, crown: !game.medals.surf });

      for (const p of pops) if (p.t < 1) drawText(ctx, p.text, YOUR_X, 60 - p.t * 20, { align: 'center', color: '#ffec27' });

      drawText(ctx, `SCORE ${score}`, 8, 8, { color: score > COCO_SCORE ? '#ffec27' : '#fff' });
      drawText(ctx, `TIME ${Math.max(0, Math.ceil(left))}`, VIEW.width / 2, 8, { align: 'center' });
      drawText(ctx, `COCO ${COCO_SCORE}`, VIEW.width - 8, 8, { align: 'right', color: '#ffe066' });

      if (phase === 'countdown') drawText(ctx, String(Math.floor(clock)), VIEW.width / 2, 90, { align: 'center', size: 16, color: '#ffec27' });
      else if (phase === 'play' && left > TIME - 5) drawText(ctx, 'SPACE = JUMP  LEFT/RIGHT = SPIN', VIEW.width / 2, 24, { align: 'center' });
      else if (phase === 'done') drawText(ctx, won ? 'YOU WIN!' : 'COCO WINS...', VIEW.width / 2, 90, { align: 'center', size: 16, color: won ? '#ffec27' : '#ff6b6b' });

      if (dialog) drawDialog(ctx, dialog);
    },
  };
}
