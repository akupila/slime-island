// DEV MODE: type the secret code in the menu to unlock everything (like real game makers do for testing!)
import { input } from './input.js';
import { VIEW, drawText } from './pixel.js';
import { ISLANDS } from './islands.js';
import { HELPERS } from './helpers.js';
import { SPORTS } from './scenes/dojo.js';

export const DEV_CODE = '5555';

// ---------- The code screen: 4 numbers you turn up and down ----------
export function createCodePad(onDone) {
  return { digits: [0, 0, 0, 0], pos: 0, time: 0, onDone };
}

const BOX = 22, GAP = 6;
// Where things are on the screen (also used for tapping on a phone)
export function codePadLayout() {
  const w = 4 * BOX + 3 * GAP;
  const x = Math.round((VIEW.width - w) / 2), y = 96;
  return {
    boxes: [0, 1, 2, 3].map((i) => ({ x: x + i * (BOX + GAP), y, w: BOX, h: BOX })),
    ok: { x: Math.round(VIEW.width / 2 - 20), y: y + 46, w: 40, h: 16 },
  };
}

export function updateCodePad(pad, dt) {
  pad.time += dt;
  const d = pad.digits;
  if (input.justPressed('ArrowUp') || input.justPressed('KeyW')) d[pad.pos] = (d[pad.pos] + 1) % 10;
  if (input.justPressed('ArrowDown') || input.justPressed('KeyS')) d[pad.pos] = (d[pad.pos] + 9) % 10;
  if (input.justPressed('ArrowLeft') || input.justPressed('KeyA')) pad.pos = (pad.pos + 3) % 4;
  if (input.justPressed('ArrowRight') || input.justPressed('KeyD')) pad.pos = (pad.pos + 1) % 4;
  // Typing numbers on a keyboard works too
  for (let n = 0; n <= 9; n++) {
    if (input.justPressed(`Digit${n}`)) {
      d[pad.pos] = n;
      pad.pos = Math.min(3, pad.pos + 1);
    }
  }
  if (input.justPressed('Space') || input.justPressed('Enter')) pad.onDone(d.join(''));
  if (input.justPressed('Escape')) pad.onDone(null);
}

// Tapping on a phone: tap a number to turn it up, tap OK to try the code
export function tapCodePad(pad, x, y) {
  const inside = (b) => x > b.x && x < b.x + b.w && y > b.y - 8 && y < b.y + b.h + 8;
  const { boxes, ok } = codePadLayout();
  boxes.forEach((b, i) => {
    if (inside(b)) {
      pad.pos = i;
      pad.digits[i] = (pad.digits[i] + 1) % 10;
    }
  });
  if (inside(ok)) pad.onDone(pad.digits.join(''));
}

export function drawCodePad(ctx, pad) {
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawText(ctx, 'DEV CODE', VIEW.width / 2, 68, { align: 'center', color: '#ffec27' });
  const { boxes, ok } = codePadLayout();
  boxes.forEach((b, i) => {
    const on = i === pad.pos;
    ctx.fillStyle = on ? '#ffec27' : '#fff';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = '#1d2b53';
    ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4);
    drawText(ctx, String(pad.digits[i]), b.x + b.w / 2, b.y + 7, { align: 'center', outline: false });
    if (on && Math.floor(pad.time * 3) % 2 === 0) {
      // little arrows above and below the number you're changing
      ctx.fillStyle = '#ffec27';
      for (let k = 0; k < 3; k++) {
        ctx.fillRect(b.x + b.w / 2 - k - 1, b.y - 6 + k, k * 2 + 2, 1);
        ctx.fillRect(b.x + b.w / 2 - k - 1, b.y + b.h + 5 - k, k * 2 + 2, 1);
      }
    }
  });
  ctx.fillStyle = '#fff';
  ctx.fillRect(ok.x, ok.y, ok.w, ok.h);
  ctx.fillStyle = '#2b8a3e';
  ctx.fillRect(ok.x + 1, ok.y + 1, ok.w - 2, ok.h - 2);
  drawText(ctx, 'OK', ok.x + ok.w / 2, ok.y + 4, { align: 'center', outline: false });
}

// ---------- The right code unlocks EVERYTHING ----------
export function unlockEverything(game) {
  for (const id of Object.keys(game.medals)) game.medals[id] = true;
  for (const s of SPORTS) game.trophies[s.id] = true;
  for (const id of Object.keys(ISLANDS)) game.gems[id] = true;
  for (const h of HELPERS) game.items[h.item.id] = 'done';
  game.unicorn = true;
  game.secretIsland = true;
  game.crystalCrown = true;
  game.hatCode = [];
  game.story = Math.max(game.story, 3); // the story is finished: Boltz is beaten
  game.devMode = true;
  game.save();
}
