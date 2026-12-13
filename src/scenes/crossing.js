// Walking (or riding!) across the bridge to the island next door.
import { PLAYER, UNICORN, drawCharacter } from '../sprites.js';
import { VIEW, drawText, drawSprite } from '../pixel.js';

export function createCrossing(from, to, riding, onArrive) {
  let time = 0;
  const TRIP = riding ? 1.6 : 2.6; // the unicorn is faster!
  return {
    update(dt) {
      time += dt;
      if (time > TRIP) onArrive();
    },
    draw(ctx) {
      const W = VIEW.width;
      // Sky with clouds
      ctx.fillStyle = '#7ec8ff';
      ctx.fillRect(0, 0, W, 140);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) {
        const x = Math.round(((i * 110 - time * 15) % (W + 120) + W + 120) % (W + 120)) - 60;
        ctx.fillRect(x, 30 + i * 16, 34, 8);
        ctx.fillRect(x + 8, 24 + i * 16, 18, 6);
      }
      // Sea
      ctx.fillStyle = from.water[0];
      ctx.fillRect(0, 140, W, 100);
      ctx.fillStyle = from.water[1];
      for (let y = 150; y < 240; y += 12) for (let x = (y * 3) % 40; x < W; x += 40) ctx.fillRect(Math.round(x + Math.sin(time * 2 + y) * 4), y, 10, 2);
      // The two islands, one on each side
      ctx.fillStyle = from.beach[0];
      ctx.fillRect(0, 132, 40, 20);
      ctx.fillStyle = from.land[0];
      ctx.fillRect(0, 122, 34, 14);
      ctx.fillStyle = to.beach[0];
      ctx.fillRect(W - 40, 132, 40, 20);
      ctx.fillStyle = to.land[0];
      ctx.fillRect(W - 34, 122, 34, 14);
      // The bridge
      ctx.fillStyle = '#5e3818';
      for (let x = 50; x < W - 40; x += 30) ctx.fillRect(x, 140, 4, 60); // posts in the water
      ctx.fillStyle = '#a0703c';
      ctx.fillRect(30, 130, W - 60, 6);
      ctx.fillStyle = '#7a5230';
      for (let x = 30; x < W - 30; x += 5) ctx.fillRect(x, 130, 1, 6);
      ctx.fillStyle = '#5e3818';
      ctx.fillRect(30, 118, W - 60, 2); // rail
      for (let x = 30; x < W - 30; x += 24) ctx.fillRect(x, 118, 2, 12);

      // You!
      const x = 30 + (time / TRIP) * (W - 60);
      const step = Math.abs(Math.sin(time * (riding ? 16 : 10)));
      if (riding) {
        drawCharacter(ctx, PLAYER, x - 5, 124 - Math.round(step * 2), { shadow: false });
        drawSprite(ctx, UNICORN, x, 130 - Math.round(step * 2));
      } else {
        drawCharacter(ctx, PLAYER, x, 130, { bounce: step, hop: step * 3, shadow: false });
      }

      drawText(ctx, 'CROSSING THE BRIDGE TO', W / 2, 196, { align: 'center' });
      drawText(ctx, `${to.name}...`, W / 2, 210, { align: 'center', color: to.hudColor || '#ffec27' });
    },
  };
}
