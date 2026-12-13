// Coin Grab (2 players): coins pop up everywhere. Grab more than your friend!
// Coins = 1 point, gems = 5 points. Watch out for SLIME PUDDLES, they make you slow!
import { createVsGame, walk, drawPlayer } from '../versus.js';
import { GEM } from '../sprites.js';
import { pixelEllipse, drawText } from '../pixel.js';

const TOP = 36;
const BOTTOM = 230;

export function createCoins(game, onDone) {
  let coins, puddles, pops, spawnIn, box;

  function spot(s) {
    return { x: 20 + Math.random() * (s.w - 40), y: TOP + 16 + Math.random() * (BOTTOM - TOP - 20) };
  }

  return createVsGame({
    title: 'COIN GRAB',
    hint: 'COIN = 1   GEM = 5   AVOID THE PUDDLES!',
    seconds: 40,
    start(s) {
      box = { left: 14, right: s.w - 14, top: TOP + 8, bottom: BOTTOM };
      const [a, b] = s.players;
      a.x = s.w / 2 - 40; a.y = 140;
      b.x = s.w / 2 + 40; b.y = 140;
      coins = [];
      pops = [];
      puddles = [];
      for (let i = 0; i < 4; i++) puddles.push({ ...spot(s), r: 14 });
      for (let i = 0; i < 5; i++) coins.push({ ...spot(s), gem: false, t: 0 });
      spawnIn = 0.5;
    },
    update(s, dt) {
      for (const p of s.players) {
        const slow = puddles.some((d) => Math.hypot((p.x - d.x) / d.r, (p.y - d.y) / (d.r / 2)) < 1);
        walk(p, slow ? 40 : 100, dt, box);
        for (let i = coins.length - 1; i >= 0; i--) {
          const c = coins[i];
          if (Math.hypot(c.x - p.x, c.y - p.y) < 11) {
            const pts = c.gem ? 5 : 1;
            p.score += pts;
            pops.push({ x: c.x, y: c.y - 14, t: 0, text: `+${pts}`, color: p.color });
            coins.splice(i, 1);
          }
        }
      }
      // New coins keep popping up (sometimes a gem!)
      spawnIn -= dt;
      if (spawnIn <= 0 && coins.length < 10) {
        coins.push({ ...spot(s), gem: Math.random() < 0.12, t: 0 });
        spawnIn = 0.45;
      }
      for (const c of coins) c.t += dt;
      for (const p of pops) p.t += dt;
    },
    draw(ctx, s) {
      ctx.fillStyle = '#8bd450';
      ctx.fillRect(0, 0, s.w, s.h);
      ctx.fillStyle = '#6fbf3a';
      for (let y = TOP; y < s.h; y += 12) for (let x = (y * 5) % 20; x < s.w; x += 20) ctx.fillRect(x, y, 2, 1);
      ctx.fillStyle = '#4f9e2b';
      ctx.fillRect(0, TOP - 4, s.w, 4);
      for (const d of puddles) {
        pixelEllipse(ctx, d.x, d.y, d.r, d.r / 2, '#3d8a2a');
        pixelEllipse(ctx, d.x, d.y, d.r - 2, d.r / 2 - 1, '#2b9348');
        pixelEllipse(ctx, d.x - 4, d.y - 2, 3, 1, '#80ed99');
      }
      for (const c of coins) {
        const pop = Math.min(1, c.t * 5); // grows when it appears
        const bob = Math.round(Math.sin(s.time * 4 + c.x) * 1.5);
        pixelEllipse(ctx, Math.round(c.x), Math.round(c.y), 4, 1, 'rgba(0,0,0,0.25)');
        if (c.gem) {
          ctx.drawImage(GEM, Math.round(c.x - GEM.width / 2), Math.round(c.y - GEM.height - 2 + bob));
        } else {
          // A spinning coin
          const w = Math.max(1, Math.round(Math.abs(Math.cos(s.time * 4 + c.x)) * 4 * pop));
          pixelEllipse(ctx, Math.round(c.x), Math.round(c.y - 7 + bob), w, Math.round(4 * pop), '#c98a00');
          pixelEllipse(ctx, Math.round(c.x), Math.round(c.y - 7 + bob), Math.max(0, w - 1), Math.max(0, Math.round(4 * pop) - 1), '#ffd43b');
        }
      }
      for (const p of [...s.players].sort((a, b) => a.y - b.y)) drawPlayer(ctx, p);
      for (const p of pops) if (p.t < 0.6) drawText(ctx, p.text, p.x, p.y - p.t * 20, { align: 'center', color: p.color });
    },
  }, onDone);
}
