// Speech boxes, like in an RPG. Press SPACE to go to the next line.
import { input } from './input.js';
import { playSound } from './music.js';
import { drawText, textWidth, VIEW } from './pixel.js';

// DEV MODE: one press skips the whole talk, so you don't have to read it
let skipText = false;
export function setSkipText(on) { skipText = on; }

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
  if (skipText && (input.justPressed('Space') || input.justPressed('Enter'))) {
    d.done = true;
    d.onDone?.();
    return;
  }
  if (input.justPressed('Space') || input.justPressed('Enter')) {
    if (d.chars < total) {
      d.chars = total; // show the whole page right away
    } else {
      d.page++;
      d.chars = 0;
      playSound('blip');
      if (d.page >= d.pages.length) {
        d.done = true;
        d.onDone?.();
      }
    }
  }
}

export function drawDialog(ctx, d) {
  if (d.done) return;
  const w = Math.min(VIEW.width - 16, 400), h = 64;
  const x = Math.round((VIEW.width - w) / 2), y = 168;
  // Box with a double border
  ctx.fillStyle = '#fff';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#29adff';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#1d2b53';
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);

  // Name tag
  const tagW = Math.ceil(textWidth(ctx, d.speaker)) + 10;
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

// A menu to pick from. UP/DOWN to choose, SPACE to pick.
export function createMenu(title, options, onPick) {
  return { title, options, index: 0, time: 0, done: false, onPick };
}

export function updateMenu(m, dt) {
  if (m.done) return;
  m.time += dt;
  if (input.justPressed('ArrowUp') || input.justPressed('KeyW')) { m.index = (m.index + m.options.length - 1) % m.options.length; playSound('click'); }
  if (input.justPressed('ArrowDown') || input.justPressed('KeyS')) { m.index = (m.index + 1) % m.options.length; playSound('click'); }
  if (input.justPressed('Space') || input.justPressed('Enter')) {
    playSound('select');
    m.done = true;
    m.onPick(m.options[m.index].value);
  }
}

export function drawMenu(ctx, m) {
  if (m.done) return;
  const w = 180, h = 26 + m.options.length * 14;
  const x = VIEW.width - w - 8, y = VIEW.height - h - 8;
  ctx.fillStyle = '#fff';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#29adff';
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.fillStyle = '#1d2b53';
  ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  drawText(ctx, m.title, x + 10, y + 9, { color: '#ffec27', outline: false });
  m.options.forEach((o, i) => {
    const oy = y + 24 + i * 14;
    const selected = i === m.index;
    if (selected && Math.floor(m.time * 4) % 2 === 0) drawText(ctx, '>', x + 8, oy, { outline: false });
    drawText(ctx, o.label, x + 20, oy, { color: selected ? '#fff' : '#8b9bb4', outline: false });
  });
}
