// This is where the game starts!
import { input } from './input.js';
import { WORLD, START, drawIsland, challengeAt } from './island.js';
import { createBlob, updateBlob, drawBlob } from './blob.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const blob = createBlob(START.x, START.y);
let time = 0;
let message = null; // { text, until }

function update(dt) {
  time += dt;
  updateBlob(blob, dt);

  const spot = challengeAt(blob.x, blob.y);
  if (spot && input.justPressed('Space')) {
    message = { text: `${spot.emoji} ${spot.name} is coming soon!`, until: time + 2 };
  }
}

function draw() {
  // The camera follows the blob, but stops at the edge of the world
  const camX = Math.max(0, Math.min(WORLD.width - canvas.width, blob.x - canvas.width / 2));
  const camY = Math.max(0, Math.min(WORLD.height - canvas.height, blob.y - canvas.height / 2));

  ctx.save();
  ctx.translate(-camX, -camY);
  drawIsland(ctx, time);
  drawBlob(ctx, blob);
  ctx.restore();

  // Text on top of everything (doesn't move with the camera)
  drawBanner('🟢 Slime Island', 20, 36, 'left');

  const spot = challengeAt(blob.x, blob.y);
  if (message && time < message.until) {
    drawBanner(message.text, canvas.width / 2, canvas.height - 40, 'center');
  } else if (spot) {
    drawBanner(`Press SPACE to play ${spot.name}!`, canvas.width / 2, canvas.height - 40, 'center');
  }
}

function drawBanner(text, x, y, align) {
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = align;
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = '#fff';
  ctx.fillText(text, x, y);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  input.endFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
