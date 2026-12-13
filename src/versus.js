// Shared bits for 2-player games (Player 1 = W A S D, Player 2 = arrow keys).
import { input } from './input.js';
import { VIEW, drawText } from './pixel.js';

// The end screen: "PLAYER 1 WINS!" and then press SPACE to go back.
export function createVersusEnd(winner, onDone) {
  let t = 0;
  return {
    update(dt) {
      t += dt;
      if (t > 1.5 && (input.justPressed('Space') || input.justPressed('Enter'))) onDone();
    },
    draw(ctx) {
      const text = winner === 0 ? "IT'S A TIE!" : `PLAYER ${winner} WINS!`;
      const color = winner === 1 ? '#2ecc40' : winner === 2 ? '#ff70c0' : '#ffec27';
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 90, VIEW.width, 50);
      drawText(ctx, text, VIEW.width / 2, 100, { align: 'center', size: 16, color });
      if (t > 1.5 && Math.floor(t * 2) % 2 === 0) drawText(ctx, 'PRESS SPACE', VIEW.width / 2, 124, { align: 'center' });
    },
  };
}
