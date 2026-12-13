// The player: a squishy green blob!
import { input } from './input.js';
import { isOnLand } from './island.js';

export function createBlob(x, y) {
  return {
    x,
    y,
    speed: 260, // pixels per second
    facing: 1, // 1 = right, -1 = left
    lookY: 0,
    moving: false,
    wobble: 0,
    color: '#2ecc40',
  };
}

export function updateBlob(blob, dt) {
  let dx = 0;
  let dy = 0;
  if (input.left()) dx -= 1;
  if (input.right()) dx += 1;
  if (input.up()) dy -= 1;
  if (input.down()) dy += 1;

  blob.moving = dx !== 0 || dy !== 0;
  if (blob.moving) {
    const len = Math.hypot(dx, dy);
    const nx = blob.x + (dx / len) * blob.speed * dt;
    const ny = blob.y + (dy / len) * blob.speed * dt;
    // Only move if we stay on the island (slime blobs can't swim!)
    if (isOnLand(nx, blob.y)) blob.x = nx;
    if (isOnLand(blob.x, ny)) blob.y = ny;
    if (dx !== 0) blob.facing = dx;
    blob.lookY = dy;
    blob.wobble += dt * 14;
  } else {
    blob.wobble += dt * 3;
  }
}

export function drawBlob(ctx, blob) {
  const { x, y } = blob;
  // Squish and stretch so it looks bouncy
  const bounce = blob.moving ? Math.abs(Math.sin(blob.wobble)) : 0;
  const breathe = Math.sin(blob.wobble) * 0.04;
  const w = 34 * (1 + breathe + bounce * 0.12);
  const h = 30 * (1 - breathe - bounce * 0.12);
  const hop = bounce * 10;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 32, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body (a dome shape)
  const top = y - hop;
  ctx.fillStyle = blob.color;
  ctx.strokeStyle = '#1b7a26';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - w, top);
  ctx.bezierCurveTo(x - w, top - h * 2.2, x + w, top - h * 2.2, x + w, top);
  ctx.quadraticCurveTo(x, top + 8, x - w, top);
  ctx.fill();
  ctx.stroke();

  // Shine
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(x - w * 0.45, top - h * 1.2, 6, 10, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // Eyes look where you're going
  const ex = blob.facing * 5;
  const ey = blob.lookY * 3;
  for (const side of [-1, 1]) {
    const eyeX = x + side * 11 + ex;
    const eyeY = top - h * 0.95 + ey;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, 7, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(eyeX + blob.facing * 2, eyeY + 1 + ey, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Happy mouth
  ctx.strokeStyle = '#1b5e20';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x + ex, top - h * 0.45 + ey, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}
