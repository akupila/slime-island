// Walking (or riding!) across the bridge to the island next door.
// You walk the same way as on the map: a bridge to the LEFT goes left, a bridge UP goes up.
import { PLAYER, UNICORN, drawCharacter } from '../sprites.js';
import { VIEW, drawText, drawSprite } from '../pixel.js';
import { createFollower, drawPet } from '../pet.js';

export function createCrossing(from, to, dir, riding, onArrive, pet = null) {
  let time = 0;
  const TRIP = riding ? 1.6 : 2.6; // the unicorn is faster!
  const sideways = dir === 'left' || dir === 'right';
  // Your pet (or egg) comes along, rolling behind you
  const buddy = createFollower(0, 0);
  buddy.moving = true;
  const petGame = { pet };
  function drawBuddy(ctx, x, y) {
    if (!pet) return;
    const back = 18;
    if (sideways) Object.assign(buddy, { x: x - (dir === 'left' ? -back : back), y, facing: dir === 'left' ? -1 : 1 });
    else Object.assign(buddy, { x, y: y + (dir === 'up' ? back : -back), facing: 1 });
    drawPet(ctx, petGame, buddy, time);
  }

  // The sea, with little waves
  function sea(ctx, top) {
    const W = VIEW.width;
    ctx.fillStyle = from.water[0];
    ctx.fillRect(0, top, W, VIEW.height - top);
    ctx.fillStyle = from.water[1];
    for (let y = top + 10; y < VIEW.height; y += 12) for (let x = (y * 3) % 40; x < W; x += 40) ctx.fillRect(Math.round(x + Math.sin(time * 2 + y) * 4), y, 10, 2);
  }

  // You (and maybe the unicorn), at x, y
  function you(ctx, x, y, flip) {
    const step = Math.abs(Math.sin(time * (riding ? 16 : 10)));
    if (riding) {
      drawCharacter(ctx, PLAYER, x + (flip ? 5 : -5), y - 6 - Math.round(step * 2), { shadow: false, flip });
      drawSprite(ctx, UNICORN, x, y - Math.round(step * 2), { flip });
    } else {
      drawCharacter(ctx, PLAYER, x, y, { bounce: step, hop: step * 3, shadow: false, flip });
    }
  }

  // Seen from the side: the bridge goes left to right
  function drawSideways(ctx) {
    const W = VIEW.width;
    const left = dir === 'left';
    // Sky with clouds
    ctx.fillStyle = '#7ec8ff';
    ctx.fillRect(0, 0, W, 140);
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      const x = Math.round(((i * 110 - time * 15) % (W + 120) + W + 120) % (W + 120)) - 60;
      ctx.fillRect(x, 30 + i * 16, 34, 8);
      ctx.fillRect(x + 8, 24 + i * 16, 18, 6);
    }
    sea(ctx, 140);
    // The island you leave on one side, the island you go to on the other
    const [onLeft, onRight] = left ? [to, from] : [from, to];
    ctx.fillStyle = onLeft.beach[0];
    ctx.fillRect(0, 132, 40, 20);
    ctx.fillStyle = onLeft.land[0];
    ctx.fillRect(0, 122, 34, 14);
    ctx.fillStyle = onRight.beach[0];
    ctx.fillRect(W - 40, 132, 40, 20);
    ctx.fillStyle = onRight.land[0];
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
    // Walk from one end to the other
    const p = time / TRIP;
    const x = left ? W - 30 - p * (W - 60) : 30 + p * (W - 60);
    drawBuddy(ctx, x, 130);
    you(ctx, x, 130, left);
  }

  // Seen from above: the bridge goes up and down
  function drawUpDown(ctx) {
    const W = VIEW.width, H = VIEW.height;
    const up = dir === 'up';
    sea(ctx, 0);
    // The island you go to is at the end you walk to
    const [onTop, onBottom] = up ? [to, from] : [from, to];
    ctx.fillStyle = onTop.beach[0];
    ctx.fillRect(0, 0, W, 30);
    ctx.fillStyle = onTop.land[0];
    ctx.fillRect(0, 0, W, 24);
    ctx.fillStyle = onBottom.beach[0];
    ctx.fillRect(0, H - 30, W, 30);
    ctx.fillStyle = onBottom.land[0];
    ctx.fillRect(0, H - 24, W, 24);
    // The bridge, straight down the middle
    const bx = Math.round(W / 2 - 14);
    ctx.fillStyle = '#5e3818';
    ctx.fillRect(bx - 2, 20, 32, H - 40);
    ctx.fillStyle = '#a0703c';
    ctx.fillRect(bx, 20, 28, H - 40);
    ctx.fillStyle = '#7a5230';
    for (let y = 20; y < H - 20; y += 5) ctx.fillRect(bx, y, 28, 1);
    ctx.fillStyle = '#5e3818';
    for (let y = 26; y < H - 20; y += 24) {
      ctx.fillRect(bx - 4, y, 4, 4); // posts
      ctx.fillRect(bx + 28, y, 4, 4);
    }
    // Walk from one end to the other
    const p = time / TRIP;
    const y = up ? H - 30 - p * (H - 60) : 40 + p * (H - 60);
    drawBuddy(ctx, W / 2, y);
    you(ctx, W / 2, y, false);
  }

  return {
    update(dt) {
      time += dt;
      buddy.spin += ((sideways ? VIEW.width : VIEW.height) / TRIP) * dt / 6 * (dir === 'left' ? -1 : 1); // roll!
      buddy.hop += dt * 14;
      if (time > TRIP) onArrive();
    },
    draw(ctx) {
      if (sideways) drawSideways(ctx);
      else drawUpDown(ctx);
      const W = VIEW.width;
      const y = sideways ? 196 : 96;
      drawText(ctx, 'CROSSING THE BRIDGE TO', W / 2, y, { align: 'center' });
      drawText(ctx, `${to.name}...`, W / 2, y + 14, { align: 'center', color: to.hudColor || '#ffec27' });
    },
  };
}
