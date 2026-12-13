// 2-Player Sled: a split-screen sled race down the mountain! Both players get the same hill.
// Dodge the trees, hit the blue SPEED ARROWS, and be first to the bottom.
import { createVsGame, stick, P1_COLOR, P2_COLOR } from '../versus.js';
import { PINE, drawCharacter } from '../sprites.js';
import { drawSprite, drawText } from '../pixel.js';

const HILL = 3000; // how long the hill is
const SLED_Y = 70; // where your sled is on your half of the screen

export function createSled(game, onDone) {
  let half, trees, boosts;

  return createVsGame({
    title: '2-PLAYER SLED',
    hint: 'STEER! P1: A D   P2: LEFT RIGHT',
    showScore: false,
    start(s) {
      half = Math.floor(s.w / 2);
      trees = [];
      boosts = [];
      for (let y = 140; y < HILL - 60; y += 22) {
        trees.push({ x: 10 + Math.random() * (half - 20), y });
        if (Math.random() < 0.4) trees.push({ x: 10 + Math.random() * (half - 20), y: y + 11 });
      }
      for (let y = 250; y < HILL - 100; y += 230) boosts.push({ x: 20 + Math.random() * (half - 40), y });
      // Keep the area around speed arrows free of trees
      trees = trees.filter((t) => !boosts.some((b) => Math.abs(b.x - t.x) < 18 && Math.abs(b.y - t.y) < 24));
      for (const p of s.players) Object.assign(p, { x: half / 2, y: 0, speed: 60, crash: 0, boost: 0, hits: new Set() });
    },
    update(s, dt) {
      for (const p of s.players) {
        const { dx } = stick(p);
        p.crash -= dt;
        p.boost -= dt;
        // Speed up going downhill (faster with a boost, very slow after a crash)
        const target = p.crash > 0 ? 15 : p.boost > 0 ? 220 : 150;
        p.speed += (target - p.speed) * Math.min(1, dt * (p.crash > 0 ? 8 : 1.2));
        p.y += p.speed * dt;
        if (p.crash <= 0) p.x = Math.max(8, Math.min(half - 8, p.x + dx * 100 * dt));
        p.facing = dx || p.facing;
        for (const [i, t] of trees.entries()) {
          if (!p.hits.has(i) && Math.abs(t.x - p.x) < 7 && Math.abs(t.y - p.y) < 6) {
            p.hits.add(i);
            p.crash = 0.7;
          }
        }
        for (const b of boosts) if (Math.abs(b.x - p.x) < 12 && Math.abs(b.y - p.y) < 8) p.boost = 1.2;
      }
      const [a, b] = s.players;
      if (a.y >= HILL || b.y >= HILL) return a.y > b.y ? 1 : b.y > a.y ? 2 : 0;
    },
    draw(ctx, s) {
      // Each player gets their own half of the screen
      for (const p of s.players) {
        const ox = (p.n - 1) * half;
        const cam = Math.round(p.y - SLED_Y);
        ctx.save();
        ctx.beginPath();
        ctx.rect(ox, 0, half, s.h);
        ctx.clip();
        ctx.translate(ox, 0);
        ctx.fillStyle = '#f4f8ff';
        ctx.fillRect(0, 0, half, s.h);
        ctx.fillStyle = '#dbe6f5';
        for (let y = -(cam % 20); y < s.h; y += 20) for (let x = (Math.floor((y + cam) / 20) * 11) % 26; x < half; x += 26) ctx.fillRect(x, y, 3, 1);
        // Speed arrows
        for (const b of boosts) {
          const y = b.y - cam;
          if (y < -20 || y > s.h + 20) continue;
          ctx.fillStyle = '#4dabf7';
          for (let i = 0; i < 3; i++) {
            ctx.fillRect(Math.round(b.x) - 6 + i, Math.round(y) - 6 + i * 4, 12 - i * 2, 2);
          }
        }
        // Finish line
        const fy = HILL - cam;
        if (fy < s.h + 10) {
          for (let x = 0; x < half; x += 6) {
            ctx.fillStyle = (x / 6) % 2 ? '#000' : '#fff';
            ctx.fillRect(x, fy, 6, 3);
            ctx.fillStyle = (x / 6) % 2 ? '#fff' : '#000';
            ctx.fillRect(x, fy + 3, 6, 3);
          }
        }
        // Trees (behind the sled if higher up the hill, in front if lower)
        const drawTrees = (front) => {
          for (const t of trees) {
            const y = t.y - cam;
            if (y < -20 || y > s.h + 20 || (t.y > p.y) !== front) continue;
            drawSprite(ctx, PINE, Math.round(t.x), Math.round(y));
          }
        };
        drawTrees(false);
        // The sled
        const sy = SLED_Y;
        ctx.fillStyle = '#8a4b1c';
        ctx.fillRect(Math.round(p.x) - 9, sy - 2, 18, 3);
        ctx.fillStyle = '#c92a2a';
        ctx.fillRect(Math.round(p.x) - 9, sy + 1, 18, 1);
        ctx.fillRect(Math.round(p.x) + 8, sy - 5, 2, 4);
        drawCharacter(ctx, p.sprite, p.x, sy - 1, { flip: p.facing < 0, bounce: p.crash > 0 ? Math.abs(Math.sin(s.time * 20)) : 0 });
        if (p.boost > 0) {
          ctx.fillStyle = '#a5d8ff';
          for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(p.x) - 8 + i * 5, sy - 22 - ((s.time * 80 + i * 7) % 16), 1, 4);
        }
        drawTrees(true);
        if (p.crash > 0) drawText(ctx, 'OOF!', p.x, sy - 32, { align: 'center', color: '#ff6b6b' });
        // How far down the hill
        drawText(ctx, `P${p.n} ${Math.min(100, Math.floor((p.y / HILL) * 100))}%`, half / 2, 22, { align: 'center', color: p.n === 1 ? P1_COLOR : P2_COLOR });
        ctx.restore();
      }
      ctx.fillStyle = '#1d2b53';
      ctx.fillRect(half - 1, 0, 2, s.h);
    },
  }, onDone);
}
