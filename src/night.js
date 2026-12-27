// DAY AND NIGHT on the islands. The clock goes round every few minutes.
import { VIEW, makeCanvas } from './pixel.js';

const DAY = 180; // seconds of daytime
const DUSK = 20; // getting dark
const NIGHT = 90; // dark night (the egg only shows up now!)
const DAWN = 20; // getting light again
export const CYCLE = DAY + DUSK + NIGHT + DAWN;
export const NIGHT_START = DAY + DUSK; // set game.clock to this to jump to night

// How dark is it? 0 = bright day, 1 = darkest night
export function darkness(clock) {
  const t = clock % CYCLE;
  if (t < DAY) return 0;
  if (t < DAY + DUSK) return (t - DAY) / DUSK;
  if (t < DAY + DUSK + NIGHT) return 1;
  return 1 - (t - DAY - DUSK - NIGHT) / DAWN;
}
export const isNight = (clock) => darkness(clock) > 0.6;

// Draw the dark sky over the screen, with holes of light. lights = [{ x, y, r }] on the screen.
let mask = null;
export function drawNight(ctx, dark, lights) {
  if (dark <= 0) return;
  if (!mask || mask.width !== VIEW.width || mask.height !== VIEW.height) [mask] = makeCanvas(VIEW.width, VIEW.height);
  const g = mask.getContext('2d');
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, mask.width, mask.height);
  g.fillStyle = `rgba(12, 16, 58, ${0.72 * dark})`;
  g.fillRect(0, 0, mask.width, mask.height);
  // Cut out round glows where the lights are
  g.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const glow = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
    glow.addColorStop(0, 'rgba(0,0,0,0.95)');
    glow.addColorStop(0.5, 'rgba(0,0,0,0.6)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
  }
  ctx.drawImage(mask, 0, 0);
}

// Fireflies drift around the island at night
export function makeFireflies(n, rand, freeSpot) {
  return Array.from({ length: n }, () => {
    const p = freeSpot(20);
    return { x: p.x, y: p.y, phase: rand() * 10 };
  });
}
export const fireflyAt = (f, time) => ({
  x: Math.round(f.x + Math.sin(time * 0.7 + f.phase) * 14),
  y: Math.round(f.y + Math.cos(time * 0.9 + f.phase * 2) * 9 - 10),
  on: Math.sin(time * 2.5 + f.phase * 3) > -0.3, // they blink
});

// A little sun or moon for the top of the screen
export function drawSkyIcon(ctx, x, y, dark) {
  if (dark < 0.5) {
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(x + 1, y, 5, 7);
    ctx.fillRect(x, y + 1, 7, 5);
    ctx.fillStyle = '#fff3bf';
    ctx.fillRect(x + 2, y + 2, 2, 2);
  } else {
    ctx.fillStyle = '#e9ecef';
    ctx.fillRect(x + 2, y, 4, 7);
    ctx.fillRect(x + 1, y + 1, 2, 5);
    ctx.fillStyle = '#1d2b53';
    ctx.fillRect(x + 4, y + 1, 2, 4); // a crescent moon
  }
}
