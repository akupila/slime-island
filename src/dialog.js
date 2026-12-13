// Speech boxes, like in an RPG. Press SPACE to go to the next line.
import { input } from './input.js';
import { drawText } from './pixel.js';

const MAX_CHARS = 34; // how many letters fit on one line

function wrap(text) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > MAX_CHARS) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  lines.push(line);
  return lines;
}

export function createDialog(speaker, pages, onDone) {
  return { speaker, pages: pages.map(wrap), page: 0, chars: 0, time: 0, done: false, onDone };
}

export function updateDialog(d, dt) {
  if (d.done) return;
  d.time += dt;
  d.chars += dt * 45; // letters per second
  const total = d.pages[d.page].join('').length;
  if (input.justPressed('Space') || input.justPressed('Enter')) {
    if (d.chars < total) {
      d.chars = total; // show the whole page right away
    } else {
      d.page++;
      d.chars = 0;
      if (d.page >= d.pages.length) {
        d.done = true;
        d.onDone?.();
      }
    }
  }
}

export function drawDialog(ctx, d) {
  if (d.done) return;
  const x = 8, y = 168, w = 304, h = 64;
  // Box with a double border
  ctx.fillStyle = '#fff';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#29adff';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#1d2b53';
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);

  // Name tag
  const tagW = d.speaker.length * 8 + 10;
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + 8, y - 8, tagW + 2, 14);
  ctx.fillStyle = '#ff004d';
  ctx.fillRect(x + 9, y - 7, tagW, 12);
  drawText(ctx, d.speaker, x + 14, y - 5, { outline: false });

  // The text appears letter by letter
  let left = Math.floor(d.chars);
  d.pages[d.page].forEach((line, i) => {
    drawText(ctx, line.slice(0, Math.max(0, left)), x + 10, y + 12 + i * 12, { outline: false });
    left -= line.length;
  });

  // Blinking arrow when the page is finished
  if (left >= 0 && Math.floor(d.time * 3) % 2 === 0) {
    ctx.fillStyle = '#fff';
    const ax = x + w - 16, ay = y + h - 12;
    ctx.fillRect(ax, ay, 7, 1);
    ctx.fillRect(ax + 1, ay + 1, 5, 1);
    ctx.fillRect(ax + 2, ay + 2, 3, 1);
    ctx.fillRect(ax + 3, ay + 3, 1, 1);
  }
}
