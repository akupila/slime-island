// Rock Jumping: hop across the slime river from rock to rock. Beat STONY's time!
import { input } from '../input.js';
import { byDifficulty } from '../difficulty.js';
import { PLAYER, STONY, drawCharacter } from '../sprites.js';
import { VIEW, drawText } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

const GOO = 200; // the top of the slime river
const SPEED = 100;
const JUMP = 270;
const GRAVITY = 780;
let STONY_TIME = 30; // seconds: beat this to win! (set by the difficulty)

function makeRocks() {
  const rocks = [{ x: 0, w: 90, top: 164, kind: 'shore' }];
  let x = 90;
  for (let i = 0; i < 18; i++) {
    x += 20 + Math.random() * 14; // the gap you have to jump
    const w = 22 + Math.round(Math.random() * 16);
    const r = Math.random();
    const kind = i < 2 ? 'solid' : r < 0.35 ? 'sink' : r < 0.6 ? 'move' : 'solid';
    rocks.push({ x, baseX: x, w, top: 152 + Math.round(Math.random() * 18), kind, sink: 0, stoodFor: 0, phase: Math.random() * 6 });
    x += w;
  }
  x += 40;
  rocks.push({ x, w: 160, top: 164, kind: 'shore', finish: true });
  return rocks;
}

const rockTop = (r) => r.top + (r.sink || 0);

export function createRocks(game, onFinish) {
  // How hard is it? (Easy / Normal / Hard)
  STONY_TIME = byDifficulty(game, { easy: 40, normal: 30, hard: 24 });
  const rocks = makeRocks();
  const finishShore = rocks[rocks.length - 1];
  const you = { x: 40, y: 164, vy: 0, on: rocks[0], facing: 1, anim: 0, wantJump: 0, airTime: 0 };
  let safe = rocks[0]; // where you come back after falling in
  let phase = 'ready';
  let clock = 1.5;
  let timer = 0;
  let time = 0;
  let splash = null;
  let dialog = null;
  let won = false;

  function respawn() {
    safe.sink = 0;
    safe.stoodFor = 0;
    you.x = safe.x + safe.w / 2;
    you.y = rockTop(safe);
    you.vy = 0;
    you.on = safe;
  }

  function updateRocks(dt) {
    for (const r of rocks) {
      if (r.kind === 'move') {
        const before = r.x;
        r.x = r.baseX + Math.sin(time * 1.5 + r.phase) * 12;
        if (you.on === r) you.x += r.x - before; // ride along
      }
      if (r.kind === 'sink') {
        if (you.on === r) {
          r.stoodFor += dt;
          if (r.stoodFor > 1) r.sink += 14 * dt;
        } else {
          r.stoodFor = 0;
          r.sink = Math.max(0, r.sink - 12 * dt);
        }
      }
    }
  }

  function updateYou(dt) {
    let dx = 0;
    if (input.left()) dx -= 1;
    if (input.right()) dx += 1;
    you.x += dx * SPEED * dt;
    if (dx) {
      you.facing = dx;
      you.anim += dt * 14;
    }
    you.x = Math.max(6, you.x);

    // Helpers that make jumping feel nicer:
    // - you can still jump a tiny moment after walking off a rock
    // - pressing jump a tiny moment before landing still counts
    if (input.justPressed('Space') || input.justPressed('ArrowUp') || input.justPressed('KeyW')) you.wantJump = 0.15;
    you.wantJump -= dt;
    you.airTime = you.on ? 0 : you.airTime + dt;
    if (you.wantJump > 0 && (you.on || (you.airTime < 0.12 && you.vy >= 0))) {
      you.vy = -JUMP;
      you.on = null;
      you.wantJump = 0;
      you.airTime = 1;
    }

    if (you.on) {
      // Walked off the edge?
      if (you.x + 7 < you.on.x || you.x - 7 > you.on.x + you.on.w) you.on = null;
      else you.y = rockTop(you.on);
    }

    if (!you.on) {
      const before = you.y;
      you.vy += GRAVITY * dt;
      you.y += you.vy * dt;
      if (you.vy > 0) {
        for (const r of rocks) {
          const top = rockTop(r);
          if (before <= top && you.y >= top && you.x + 7 > r.x && you.x - 7 < r.x + r.w && top < GOO) {
            you.y = top;
            you.vy = 0;
            you.on = r;
            if (r.kind !== 'sink') safe = r;
            break;
          }
        }
      }
    }

    // Fell into the slime!
    if (you.y > GOO + 4) {
      splash = { x: you.x, t: 0 };
      respawn();
    }
  }

  return {
    update(dt) {
      time += dt;
      if (splash) splash.t += dt;

      if (phase === 'ready') {
        clock -= dt;
        updateRocks(dt);
        if (clock <= 0) phase = 'go';
        return;
      }

      if (phase === 'go') {
        timer += dt;
        updateRocks(dt);
        updateYou(dt);
        if (you.on === finishShore) {
          phase = 'done';
          won = timer < STONY_TIME;
          clock = 0;
        }
        return;
      }

      // phase === 'done'
      clock += dt;
      if (!dialog && clock > 1.2) {
        const lines = won
          ? [`${timer.toFixed(1)} seconds?! That's faster than me!`, 'Respect, little blob. You are the new Rock Jumping Champion!', 'Take the ROCK MEDAL. You earned it!']
          : [`${timer.toFixed(1)} seconds. Not bad... but my record is ${STONY_TIME} seconds.`, "Tip: don't stand still on the brown cracked rocks. They sink!", 'Come back and try again!'];
        dialog = createDialog('STONY', lines, () => onFinish(won));
      }
      if (dialog) updateDialog(dialog, dt);
    },

    draw(ctx) {
      const worldEnd = finishShore.x + finishShore.w;
      const cam = Math.round(Math.max(0, Math.min(worldEnd - VIEW.width, you.x - 120)));

      // Sunset sky
      const bands = ['#2b1b4f', '#4a2a6e', '#7b3f8c', '#c45c8a', '#f08a6c', '#ffc07a'];
      bands.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(0, i * 34, VIEW.width, 34);
      });
      ctx.fillStyle = '#ffec9e';
      ctx.fillRect(220 - Math.round(cam * 0.05), 110, 24, 24);

      // Far-away cliffs
      ctx.fillStyle = '#3d2a5c';
      for (let x = 0; x < VIEW.width; x += 4) {
        const wx = x + cam * 0.3;
        const h = 40 + Math.round(20 * Math.sin(wx * 0.02) + 10 * Math.sin(wx * 0.07));
        ctx.fillRect(x, 200 - h, 4, h);
      }

      // Rocks and shores
      for (const r of rocks) {
        const sx = Math.round(r.x - cam);
        if (sx > VIEW.width || sx + r.w < 0) continue;
        const top = Math.round(rockTop(r));
        // A tiny shake right before a cracked rock sinks
        const shake = r.kind === 'sink' && r.stoodFor > 0.2 && r.sink < 1 ? Math.round(Math.sin(time * 60)) : 0;
        const x = sx + shake;
        if (r.kind === 'shore') {
          ctx.fillStyle = '#7a4a24';
          ctx.fillRect(x, top, r.w, 240 - top);
          ctx.fillStyle = '#8bd450';
          ctx.fillRect(x, top, r.w, 5);
          ctx.fillStyle = '#6fbf3a';
          ctx.fillRect(x, top + 5, r.w, 2);
          continue;
        }
        const colors = {
          solid: ['#2e2e2e', '#8d8d8d', '#b8b8b8'],
          sink: ['#3b2a1e', '#a0785a', '#c9a27e'],
          move: ['#1e2e3b', '#6f8fa8', '#9fc0d8'],
        }[r.kind];
        ctx.fillStyle = colors[0];
        ctx.fillRect(x, top, r.w, 240 - top);
        ctx.fillStyle = colors[1];
        ctx.fillRect(x + 1, top + 1, r.w - 2, 240 - top);
        ctx.fillStyle = colors[2];
        ctx.fillRect(x + 1, top + 1, r.w - 2, 3);
        if (r.kind === 'sink') {
          // Cracks
          ctx.fillStyle = colors[0];
          ctx.fillRect(x + 5, top + 4, 1, 3);
          ctx.fillRect(x + 6, top + 7, 1, 3);
          ctx.fillRect(x + r.w - 8, top + 5, 1, 4);
        }
      }

      // Stony waits at the finish
      const stonyX = finishShore.x + 110 - cam;
      drawCharacter(ctx, STONY, stonyX, finishShore.top, { flip: true, bounce: (Math.sin(time * 4) + 1) / 4, crown: !game.medals.rocks });
      ctx.fillStyle = '#5e3818';
      ctx.fillRect(Math.round(finishShore.x + 30 - cam), finishShore.top - 30, 2, 30);
      ctx.fillStyle = '#ff2e4d';
      ctx.fillRect(Math.round(finishShore.x + 32 - cam), finishShore.top - 30, 14, 9);

      // You
      const moving = you.on && (input.left() || input.right()) && phase === 'go';
      const bounce = moving ? Math.abs(Math.sin(you.anim)) : you.on ? 0 : 0.0;
      drawCharacter(ctx, PLAYER, you.x - cam, you.y, { flip: you.facing < 0, bounce, hop: moving ? bounce * 2 : 0 });

      // The slime river (drawn last, so things look like they're in it)
      ctx.fillStyle = '#39d353';
      ctx.fillRect(0, GOO + 2, VIEW.width, 240 - GOO);
      ctx.fillStyle = '#7dff8a';
      for (let x = 0; x < VIEW.width; x += 8) {
        const wave = Math.round(Math.sin((x + cam) * 0.1 + time * 3) * 1.5);
        ctx.fillRect(x, GOO + wave, 8, 3);
      }
      ctx.fillStyle = '#c6ffcb';
      for (let i = 0; i < 12; i++) {
        const t = (time * 0.7 + i * 0.37) % 1.5;
        if (t < 0.6) ctx.fillRect(((i * 53 - cam) % VIEW.width + VIEW.width) % VIEW.width, GOO + 18 - Math.round(t * 20), 2, 2);
      }

      if (splash && splash.t < 0.8) {
        drawText(ctx, 'SPLOSH!', splash.x - cam, GOO - 30 - splash.t * 20, { align: 'center', color: '#7dff8a' });
      }

      // Timers
      drawText(ctx, `TIME ${timer.toFixed(1)}`, 6, 6, { color: timer < STONY_TIME ? '#fff' : '#ff6b6b' });
      drawText(ctx, `STONY ${STONY_TIME.toFixed(1)}`, VIEW.width - 6, 6, { align: 'right', color: '#ccc' });

      if (phase === 'ready') {
        drawText(ctx, clock > 0.5 ? 'READY...' : 'GO!', VIEW.width / 2, 70, { align: 'center', size: 16, color: '#ffec27' });
      } else if (phase === 'go' && timer < 4) {
        drawText(ctx, 'ARROWS = MOVE  SPACE = JUMP', VIEW.width / 2, 40, { align: 'center' });
      } else if (phase === 'done') {
        drawText(ctx, won ? 'NEW RECORD!' : 'TOO SLOW...', VIEW.width / 2, 70, { align: 'center', size: 16, color: won ? '#ffec27' : '#ff6b6b' });
      }

      if (dialog) drawDialog(ctx, dialog);
    },
  };
}
