// A short boat trip between islands.
import { PLAYER, drawBoat } from '../sprites.js';
import { VIEW, drawText, drawSprite } from '../pixel.js';

export function createSail(islandName, onArrive) {
  let time = 0;
  return {
    update(dt) {
      time += dt;
      if (time > 3) onArrive();
    },
    draw(ctx) {
      // Sky and sun
      ctx.fillStyle = '#7ec8ff';
      ctx.fillRect(0, 0, VIEW.width, 120);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(VIEW.width - 70, 30, 20, 20);
      // Clouds drifting by
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 4; i++) {
        const x = Math.round(((i * 110 - time * 40) % (VIEW.width + 120) + VIEW.width + 120) % (VIEW.width + 120)) - 60;
        ctx.fillRect(x, 40 + i * 14, 34, 8);
        ctx.fillRect(x + 8, 34 + i * 14, 18, 6);
      }
      // Sea with waves rushing past
      ctx.fillStyle = '#2f80c0';
      ctx.fillRect(0, 120, VIEW.width, 120);
      ctx.fillStyle = '#5db4e8';
      for (let y = 128; y < 240; y += 12) {
        for (let x = 0; x < VIEW.width + 40; x += 40) {
          const wx = Math.round(((x + (y % 24) * 2 - time * (60 + y / 2)) % (VIEW.width + 40) + VIEW.width + 40) % (VIEW.width + 40)) - 20;
          ctx.fillRect(wx, y, 10, 2);
        }
      }
      // The boat with you in it
      const bob = Math.round(Math.sin(time * 4) * 2);
      drawSprite(ctx, PLAYER, VIEW.width / 2 - 8, 150 + bob);
      drawBoat(ctx, VIEW.width / 2, 160, bob);
      drawText(ctx, `SAILING TO`, VIEW.width / 2, 196, { align: 'center' });
      drawText(ctx, `${islandName}...`, VIEW.width / 2, 210, { align: 'center', color: '#ffec27' });
    },
  };
}
