// The Running Race: you vs BIG GOO! You run by yourself, press SPACE to jump.
import { input, P1, P2 } from '../input.js';
import { createVersusEnd } from '../versus.js';
import { byDifficulty } from '../difficulty.js';
import { PLAYER, PLAYER2, BIG_GOO, ROCK, drawCharacter } from '../sprites.js';
import { VIEW, drawSprite, drawText, pixelEllipse } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

const TRACK = 2400; // how long the race is, in pixels
const LANE_CHAMP = 176; // where Big Goo's feet are
const LANE_YOU = 204; // where your feet are
const YOUR_SPEED = 120;
let CHAMP_SPEED = 108; // set by the difficulty
const SLOW_SPEED = 30; // when you bump into something
const JUMP = 230;
const GRAVITY = 700;

function makeObstacles() {
  const list = [];
  let x = 320;
  while (x < TRACK - 150) {
    const rock = Math.random() < 0.5;
    list.push({ x, w: rock ? 12 : 18, h: rock ? 8 : 3, rock, hitYou: false });
    x += 170 + Math.random() * 110;
  }
  return list;
}

// versus = true: 2 players! Player 2 (arrow keys) runs in the back lane instead of Big Goo.
export function createRace(game, onFinish, versus = false) {
  // How hard is it? (Easy / Normal / Hard)
  CHAMP_SPEED = byDifficulty(game, { easy: 98, normal: 108, hard: 117 });
  const obstacles = makeObstacles();
  const you = { x: 20, y: 0, vy: 0, slow: 0 };
  const champ = { x: 20, y: 0, vy: 0, slow: 0 };
  let versusEnd = null;
  const pops = []; // little words like "SPLAT!"
  let phase = 'countdown';
  let clock = 3.99;
  let winner = null;
  let dialog = null;
  let time = 0;

  function jump(r) {
    if (r.y === 0) r.vy = JUMP;
  }
  function fall(r, dt) {
    r.y += r.vy * dt;
    r.vy -= GRAVITY * dt;
    if (r.y <= 0) {
      r.y = 0;
      r.vy = 0;
    }
  }

  function finish(who) {
    phase = 'done';
    winner = who;
    clock = 0;
  }

  return {
    update(dt) {
      time += dt;
      for (const p of pops) p.t += dt;

      if (phase === 'countdown') {
        clock -= dt;
        if (clock < 1) phase = 'running';
        return;
      }

      if (phase === 'running') {
        clock -= dt; // keeps the "GO!" on screen for a moment

        // A runner: moves forward, jumps, and gets slow when bumping into things
        const run = (r, jumpPressed, hitKey, lane) => {
          r.slow -= dt;
          r.x += (r.slow > 0 ? SLOW_SPEED : YOUR_SPEED) * dt;
          if (jumpPressed) jump(r);
          fall(r, dt);
          for (const o of obstacles) {
            const touching = r.x + 6 > o.x && r.x - 6 < o.x + o.w && r.y < o.h;
            if (touching && !o[hitKey]) {
              o[hitKey] = true;
              r.slow = 0.7;
              pops.push({ text: o.rock ? 'BONK!' : 'SPLAT!', x: r.x, y: lane - 30, t: 0 });
            }
          }
        };

        if (versus) {
          run(you, input.justPressed(P1.up), 'hitYou', LANE_YOU);
          run(champ, input.justPressed(P2.up), 'hitP2', LANE_CHAMP);
        } else {
          run(you, input.justPressed('Space') || input.justPressed('ArrowUp') || input.justPressed('KeyW'), 'hitYou', LANE_YOU);
          // Big Goo jumps over everything perfectly
          champ.x += CHAMP_SPEED * dt;
          const next = obstacles.find((o) => o.x + o.w > champ.x);
          if (next && next.x - champ.x < 24) jump(champ);
          fall(champ, dt);
        }

        if (you.x >= TRACK) finish('you');
        else if (champ.x >= TRACK) finish('champ');
        return;
      }

      // phase === 'done'
      clock += dt;
      if (versus) {
        if (!versusEnd) versusEnd = createVersusEnd(winner === 'you' ? 1 : 2, () => onFinish(false));
        versusEnd.update(dt);
        return;
      }
      if (!dialog && clock > 1.5) {
        const won = winner === 'you';
        const lines = won
          ? ['WHAT?! No way!', "You're faster than me, little blob!", 'Here, take the RUNNING MEDAL. You earned it!']
          : ['HA HA! Too slow!', "Jump over puddles and rocks, or you'll get stuck!", 'Come back and race me again!'];
        dialog = createDialog('BIG GOO', lines, () => onFinish(won));
      }
      if (dialog) updateDialog(dialog, dt);
    },

    draw(ctx) {
      // In 2-player mode the camera follows whoever is behind, so you can see both
      const cam = Math.round(Math.max(0, (versus ? Math.min(you.x, champ.x) : you.x) - 90));

      // Sky
      ctx.fillStyle = '#7ec8ff';
      ctx.fillRect(0, 0, VIEW.width, 60);
      ctx.fillStyle = '#9ed6ff';
      ctx.fillRect(0, 60, VIEW.width, 40);
      ctx.fillStyle = '#c2e6ff';
      ctx.fillRect(0, 100, VIEW.width, 60);

      // Clouds (move slowly = far away)
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) {
        const cx = Math.round((((i * 140 - cam * 0.15) % 840) + 840) % 840) - 60;
        const cy = 22 + ((i * 37) % 60);
        ctx.fillRect(cx, cy, 32, 8);
        ctx.fillRect(cx + 6, cy - 6, 18, 6);
      }

      // Slimy hills
      ctx.fillStyle = '#4fa83d';
      for (let x = 0; x < VIEW.width; x += 4) {
        const wx = x + cam * 0.4;
        const h = 24 + Math.round(12 * Math.sin(wx * 0.015) + 8 * Math.sin(wx * 0.04));
        ctx.fillRect(x, 152 - h, 4, h);
      }

      // Grass, two running lanes and dirt
      ctx.fillStyle = '#8bd450';
      ctx.fillRect(0, 152, VIEW.width, 64);
      ctx.fillStyle = '#e07b39';
      ctx.fillRect(0, 164, VIEW.width, 16);
      ctx.fillRect(0, 190, VIEW.width, 18);
      ctx.fillStyle = '#fff';
      for (const y of [164, 179, 190, 207]) ctx.fillRect(0, y, VIEW.width, 1);
      ctx.fillStyle = '#7a4a24';
      ctx.fillRect(0, 216, VIEW.width, 24);
      ctx.fillStyle = '#5e3818';
      for (let x = -(cam % 24); x < VIEW.width; x += 24) ctx.fillRect(x + 6, 224, 3, 2);

      // Finish line (checkered)
      const fx = TRACK - cam;
      if (fx > -20 && fx < VIEW.width + 20) {
        for (let y = 164; y < 208; y += 4) {
          for (let i = 0; i < 2; i++) {
            ctx.fillStyle = (y / 4 + i) % 2 ? '#000' : '#fff';
            ctx.fillRect(fx + i * 4, y, 4, 4);
          }
        }
        ctx.fillStyle = '#5e3818';
        ctx.fillRect(fx - 30, 120, 2, 44);
        ctx.fillRect(fx + 36, 120, 2, 44);
        ctx.fillStyle = '#ff2e4d';
        ctx.fillRect(fx - 30, 116, 68, 14);
        drawText(ctx, 'FINISH', fx + 4, 119, { align: 'center' });
      }

      // Obstacles in both lanes
      for (const o of obstacles) {
        const sx = o.x - cam;
        if (sx < -20 || sx > VIEW.width + 20) continue;
        for (const lane of [LANE_CHAMP, LANE_YOU]) {
          if (o.rock) {
            drawSprite(ctx, ROCK, sx + o.w / 2, lane + 1);
          } else {
            pixelEllipse(ctx, sx + o.w / 2, lane - 1, o.w / 2, 2, '#4f9e2b');
            pixelEllipse(ctx, sx + o.w / 2, lane - 2, o.w / 2 - 2, 1, '#9be564');
          }
        }
      }

      // Runners
      const runBounce = (r, speed) => (r.y > 0 ? 0 : Math.abs(Math.sin(time * speed)));
      drawCharacter(ctx, versus ? PLAYER2 : BIG_GOO, champ.x - cam, LANE_CHAMP, { hop: champ.y, bounce: phase === 'running' ? runBounce(champ, 14) : 0, crown: !versus });
      drawCharacter(ctx, PLAYER, you.x - cam, LANE_YOU, { hop: you.y, bounce: phase === 'running' ? runBounce(you, 16) : 0 });
      if (you.slow > 0) {
        // Dizzy stars
        for (let i = 0; i < 3; i++) {
          const a = time * 8 + (i * Math.PI * 2) / 3;
          ctx.fillStyle = '#ffec27';
          ctx.fillRect(Math.round(you.x - cam + Math.cos(a) * 10), Math.round(LANE_YOU - you.y - 20 + Math.sin(a) * 3), 2, 2);
        }
      }

      for (const p of pops) {
        if (p.t < 0.8) drawText(ctx, p.text, p.x - cam, p.y - p.t * 20, { align: 'center', color: '#ffec27' });
      }

      // Progress bar at the top
      ctx.fillStyle = '#1d2b53';
      ctx.fillRect(40, 12, VIEW.width - 80, 4);
      const pos = (r) => 40 + Math.round((VIEW.width - 84) * Math.min(1, r.x / TRACK));
      ctx.fillStyle = versus ? '#ff70c0' : '#9b5de5';
      ctx.fillRect(pos(champ), 8, 4, 12);
      ctx.fillStyle = '#2ecc40';
      ctx.fillRect(pos(you), 8, 4, 12);
      drawText(ctx, 'START', 40, 24, { color: '#ccc' });
      drawText(ctx, 'END', VIEW.width - 40, 24, { align: 'right', color: '#ccc' });

      // Big text in the middle
      if (phase === 'countdown') {
        drawText(ctx, String(Math.floor(clock)), VIEW.width / 2, 70, { align: 'center', size: 16, color: '#ffec27' });
      } else if (phase === 'running' && clock > 0) {
        drawText(ctx, 'GO!', VIEW.width / 2, 70, { align: 'center', size: 16, color: '#2ecc40' });
      } else if (phase === 'running' && time < 7) {
        drawText(ctx, versus ? 'P1: W = JUMP    P2: UP = JUMP' : 'SPACE = JUMP', VIEW.width / 2, 70, { align: 'center' });
      } else if (phase === 'done' && !versus) {
        const won = winner === 'you';
        drawText(ctx, won ? 'YOU WIN!' : 'BIG GOO WINS...', VIEW.width / 2, 70, { align: 'center', size: 16, color: won ? '#ffec27' : '#ff6b6b' });
      }

      if (dialog) drawDialog(ctx, dialog);
      if (versusEnd) versusEnd.draw(ctx);
    },
  };
}
