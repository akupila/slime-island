// Helpers for drawing crisp pixel art.

// The game is drawn small (240 pixels tall) and then blown up to fill the browser window.
// The width changes to match the window's shape (see resize() in main.js).
export const VIEW = { width: 320, height: 240 };

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

// Turn a picture made of letters into a sprite.
// Each letter is one pixel; the palette says which color each letter is.
// A '.' (or any letter not in the palette) is see-through.
export function makeSprite(rows, palette) {
  const w = rows[0].length;
  const [c, g] = makeCanvas(w, rows.length);
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`Sprite row ${y} is ${row.length} wide, expected ${w}: "${row}"`);
    [...row].forEach((ch, x) => {
      if (palette[ch]) {
        g.fillStyle = palette[ch];
        g.fillRect(x, y, 1, 1);
      }
    });
  });
  return c;
}

// Draw a sprite with its bottom-middle at (x, y).
export function drawSprite(ctx, sprite, x, y, { flip = false, scaleX = 1, scaleY = 1 } = {}) {
  const w = Math.round(sprite.width * scaleX);
  const h = Math.round(sprite.height * scaleY);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sprite, -Math.floor(w / 2), -h, w, h);
  ctx.restore();
}

// A filled oval made of square pixels.
export function pixelEllipse(g, cx, cy, rx, ry, color) {
  g.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const half = Math.round(rx * Math.sqrt(1 - (y / ry) ** 2));
    g.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, 1);
  }
}

export function drawShadow(ctx, x, y, w) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(Math.round(x - w / 2 + 2), Math.round(y - 1), w - 4, 3);
  ctx.fillRect(Math.round(x - w / 2), Math.round(y), w, 1);
}

// Pixel-font text. size should be 8 or 16 to stay crisp.
export function drawText(ctx, text, x, y, { color = '#fff', align = 'left', size = 8, outline = true } = {}) {
  // Smooth, sharp letters (the pictures stay pixel art) with a soft dark outline
  ctx.font = textFont(size);
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  x = Math.round(x);
  y = Math.round(y);
  if (outline) {
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.strokeText(text, x, y - 1);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y - 1);
}
const textFont = (size) => `bold ${Math.round(size * 1.3)}px "Trebuchet MS", "Arial Rounded MT Bold", Verdana, sans-serif`;

// How wide is this text?
export function textWidth(ctx, text, size = 8) {
  ctx.font = textFont(size);
  return ctx.measureText(text).width;
}

// Random numbers that come out the same every time (so the island looks the same on every reload).
export function seededRandom(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}
