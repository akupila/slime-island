// All the pixel-art pictures in the game.
import { makeCanvas, makeSprite, drawSprite, drawShadow } from './pixel.js';

// Draws a blob shape pixel by pixel: round on top, flatter on the bottom.
function makeBlobBody(w, h, { body, light, dark, outline }) {
  const [c, g] = makeCanvas(w, h);
  const mid = h * 0.6;
  const inside = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const nx = (x + 0.5 - w / 2) / (w / 2);
    const py = y + 0.5;
    if (py < mid) return nx * nx + ((py - mid) / mid) ** 2 <= 1;
    return nx ** 4 + ((py - mid) / (h - mid)) ** 4 <= 1;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      let color = body;
      if (edge) color = outline;
      else if (y > h * 0.78) color = dark;
      else if ((x - w * 0.28) ** 2 + (y - h * 0.3) ** 2 < (w * 0.1) ** 2) color = light;
      g.fillStyle = color;
      g.fillRect(x, y, 1, 1);
    }
  }
  return { c, g, inside };
}

function dots(g, color, points) {
  g.fillStyle = color;
  for (const [x, y] of points) g.fillRect(x, y, 1, 1);
}

// --- The player: a green blob (16 x 14) ---
function makePlayer() {
  const { c, g } = makeBlobBody(16, 14, { body: '#2ecc40', light: '#a6ffb0', dark: '#21a131', outline: '#0f4d17' });
  dots(g, '#fff', [[4, 5], [5, 5], [4, 6], [5, 6], [4, 7], [5, 7], [10, 5], [11, 5], [10, 6], [11, 6], [10, 7], [11, 7]]);
  dots(g, '#000', [[5, 6], [5, 7], [11, 6], [11, 7]]);
  dots(g, '#0f4d17', [[6, 9], [7, 10], [8, 10], [9, 9]]);
  return c;
}

// --- Big Goo, the Running Champion: big purple slime with a headband (24 x 20) ---
function makeBigGoo() {
  const { c, g, inside } = makeBlobBody(24, 20, { body: '#9b5de5', light: '#d7b8ff', dark: '#7a3fc4', outline: '#3d1466' });
  // Red headband
  g.fillStyle = '#ff2e4d';
  for (let y = 4; y <= 5; y++) for (let x = 1; x < 23; x++) if (inside(x, y) && inside(x - 1, y) && inside(x + 1, y)) g.fillRect(x, y, 1, 1);
  // Angry eyebrows, eyes and a big grin
  dots(g, '#3d1466', [[5, 7], [6, 7], [7, 8], [8, 8], [18, 7], [17, 7], [16, 8], [15, 8]]);
  g.fillStyle = '#fff';
  g.fillRect(6, 9, 3, 3);
  g.fillRect(15, 9, 3, 3);
  dots(g, '#000', [[8, 10], [8, 11], [17, 10], [17, 11]]);
  g.fillStyle = '#fff';
  g.fillRect(9, 14, 6, 1);
  dots(g, '#3d1466', [[8, 14], [15, 14], [9, 15], [10, 15], [11, 15], [12, 15], [13, 15], [14, 15]]);
  return c;
}

// --- Stony, the Rock Jumping Champion: a gray rock blob with cool sunglasses (22 x 18) ---
function makeStony() {
  const { c, g } = makeBlobBody(22, 18, { body: '#9a9a9a', light: '#d6d6d6', dark: '#707070', outline: '#2e2e2e' });
  // Cracks and spots so it looks rocky
  dots(g, '#6b6b6b', [[15, 3], [16, 4], [16, 5], [4, 13], [5, 14], [17, 13], [12, 2]]);
  // Sunglasses
  g.fillStyle = '#111';
  g.fillRect(4, 7, 6, 3);
  g.fillRect(12, 7, 6, 3);
  g.fillRect(10, 7, 2, 1);
  dots(g, '#5ad1ff', [[5, 7], [13, 7]]);
  // Smirk
  dots(g, '#2e2e2e', [[9, 13], [10, 13], [11, 13], [12, 12], [13, 12]]);
  return c;
}

// --- Friendly blobs that live on the other islands (16 x 14) ---
function makeFriend(colors, extra) {
  const { c, g, inside } = makeBlobBody(16, 14, colors);
  dots(g, '#fff', [[4, 5], [5, 5], [4, 6], [5, 6], [4, 7], [5, 7], [10, 5], [11, 5], [10, 6], [11, 6], [10, 7], [11, 7]]);
  dots(g, '#000', [[4, 6], [4, 7], [10, 6], [10, 7]]);
  dots(g, colors.outline, [[6, 9], [7, 10], [8, 10], [9, 9]]);
  extra(g, inside);
  return c;
}
const fillRows = (g, inside, color, y1, y2) => {
  g.fillStyle = color;
  for (let y = y1; y <= y2; y++) for (let x = 0; x < 16; x++) if (inside(x, y) && inside(x - 1, y) && inside(x + 1, y)) g.fillRect(x, y, 1, 1);
};

// Frosty: a snow blob with a red scarf
export const FROSTY = makeFriend({ body: '#f4f8ff', light: '#fff', dark: '#c9d8ee', outline: '#4a6a8a' }, (g, inside) => {
  fillRows(g, inside, '#e63946', 11, 12);
  dots(g, '#e63946', [[11, 13], [12, 13]]);
});
// Ember: a lava blob with sooty spots
export const EMBER = makeFriend({ body: '#ff7b2e', light: '#ffd166', dark: '#d9480f', outline: '#6a1b00' }, (g) => {
  dots(g, '#6a1b00', [[3, 3], [12, 2], [13, 9], [2, 10]]);
  dots(g, '#ffd166', [[7, 0], [8, 0], [8, 1]]);
});
// Coco: a sunny blob with a flower
export const COCO = makeFriend({ body: '#ffd43b', light: '#fff3bf', dark: '#f0b400', outline: '#7a5200' }, (g) => {
  dots(g, '#ff4fa3', [[12, 0], [11, 1], [13, 1], [12, 2]]);
  dots(g, '#fff', [[12, 1]]);
});
// Max: a city blob with a cap
export const MAX = makeFriend({ body: '#4dabf7', light: '#d0ebff', dark: '#1c7ed6', outline: '#0b3d6b' }, (g, inside) => {
  fillRows(g, inside, '#e03131', 0, 3);
  g.fillStyle = '#e03131';
  g.fillRect(10, 3, 6, 1);
});

// Jelly, the Dancing Champion: a pink disco slime with a star (20 x 17)
function makeJelly() {
  const { c, g } = makeBlobBody(20, 17, { body: '#ff70c0', light: '#ffd1ec', dark: '#e0459c', outline: '#6b0f45' });
  // Star on top
  dots(g, '#ffd43b', [[13, 1], [12, 2], [13, 2], [14, 2], [13, 3], [11, 2], [15, 2]]);
  // Big sparkly eyes
  g.fillStyle = '#fff';
  g.fillRect(5, 6, 3, 4);
  g.fillRect(12, 6, 3, 4);
  dots(g, '#000', [[6, 7], [6, 8], [13, 7], [13, 8]]);
  dots(g, '#fff', [[6, 7], [13, 7]]);
  dots(g, '#000', [[7, 8], [14, 8]]);
  // Open happy mouth
  g.fillStyle = '#6b0f45';
  g.fillRect(8, 12, 4, 2);
  dots(g, '#ff2e4d', [[9, 13], [10, 13]]);
  return c;
}
export const JELLY = makeJelly();

// Sensei, the wise old master of the dojo, with bushy eyebrows and a beard (18 x 15)
function makeSensei() {
  const { c, g } = makeBlobBody(18, 15, { body: '#b8c4d6', light: '#e9eef5', dark: '#8d9ab0', outline: '#3d4a5c' });
  dots(g, '#fff', [[3, 4], [4, 4], [5, 4], [6, 4], [11, 4], [12, 4], [13, 4], [14, 4], [2, 5], [15, 5]]);
  dots(g, '#3d4a5c', [[4, 6], [5, 6], [6, 6], [11, 6], [12, 6], [13, 6]]); // eyes closed: very wise
  g.fillStyle = '#fff';
  g.fillRect(5, 9, 8, 1);
  g.fillRect(6, 10, 6, 2);
  g.fillRect(7, 12, 4, 1);
  g.fillRect(8, 13, 2, 1);
  // Black belt
  dots(g, '#222', [[1, 11], [16, 11]]);
  return c;
}
export const SENSEI = makeSensei();

const TROPHY_ROWS = ['..yyyyyyy..', 'yyywyyyyyyy', 'y.ywyyyyy.y', 'y.ywyyyyy.y', '.yyyyyyyyy.', '...yyyyy...', '....yyy....', '.....y.....', '....yyy....', '..ooooooo..', '..ooooooo..'];
export const TROPHY = makeSprite(TROPHY_ROWS, { y: '#ffd43b', w: '#fff6bf', o: '#8a5a2b' });
export const TROPHY_EMPTY = makeSprite(TROPHY_ROWS, { y: '#4a3f5c', w: '#4a3f5c', o: '#3a3048' });

export const PLAYER = makePlayer();
export const BIG_GOO = makeBigGoo();
export const STONY = makeStony();

export const PINE = makeSprite(
  [
    '.....w.....',
    '....www....',
    '...wwgww...',
    '....ggg....',
    '...gwwwg...',
    '..wwgggww..',
    '...ggggg...',
    '..ggwwwgg..',
    '.wwgggggww.',
    '..ggggggg..',
    '.ggggggggg.',
    'ggggggggggg',
    '....ttt....',
    '....ttt....',
  ],
  { w: '#ffffff', g: '#1f6b45', t: '#6b4226' },
);

export const PALM = makeSprite(
  [
    '...llll.llll...',
    '.lllllllllllll.',
    'll..lllllll..ll',
    'l..ll.ttt.ll..l',
    '..l...tct...l..',
    '......ttt......',
    '.......tt......',
    '.......tt......',
    '......tt.......',
    '......tt.......',
    '......tt.......',
    '.....tt........',
    '.....tt........',
    '.....tt........',
    '....tttt.......',
  ],
  { l: '#2fbf4a', t: '#a0703c', c: '#6b3e1e' },
);

export const CROWN = makeSprite(
  ['y...y...y', 'yy.yyy.yy', 'yyyyryyyy', 'ooooooooo'],
  { y: '#ffd23f', o: '#b8860b', r: '#ff3b3b' },
);

export const MUSHROOM = makeSprite(
  ['..kkkk..', '.kpwppk.', 'kppppwpk', 'kpwppppk', '.kkkkkk.', '..ksdk..', '..ksdk..', '..kkkk..'],
  { k: '#5a1036', p: '#ff4fa3', w: '#fff', s: '#f5f0e1', d: '#c9bfa6' },
);

export const ROCK = makeSprite(
  [
    '....kkkk....',
    '..kkllrrkk..',
    '.klllrrrrdk.',
    '.klrrrrrrdk.',
    'krrrrrrrrddk',
    'krrrrrrrdddk',
    'kdrrrrrddddk',
    '.kkkkkkkkkk.',
  ],
  { k: '#3e3e3e', r: '#8d8d8d', l: '#b8b8b8', d: '#6a6a6a' },
);

export const MEDAL = makeSprite(
  ['r.....b', '.r...b.', '..ryb..', '.yyyyy.', '.yyoyy.', '.yyyyy.', '..yyy..'],
  { r: '#ff2e4d', b: '#29adff', y: '#ffd23f', o: '#b8860b' },
);

// --- BOLTZ, the cheating robot from Blob City (22 x 24) ---
function makeBoltz() {
  const [c, g] = makeCanvas(22, 24);
  const box = (x, y, w, h, color) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  // Antenna
  box(10, 1, 2, 3, '#495057');
  box(9, 0, 4, 2, '#ff2e4d');
  // Head with a visor and angry red eyes
  box(4, 3, 14, 9, '#343a40');
  box(5, 4, 12, 7, '#adb5bd');
  box(6, 6, 10, 3, '#111');
  box(7, 7, 2, 1, '#ff2e4d');
  box(13, 7, 2, 1, '#ff2e4d');
  box(6, 5, 3, 1, '#343a40');
  box(13, 5, 3, 1, '#343a40');
  // Body with blinking lights
  box(2, 12, 18, 10, '#343a40');
  box(3, 13, 16, 8, '#868e96');
  box(7, 15, 8, 4, '#495057');
  box(8, 16, 2, 2, '#2ecc40');
  box(11, 16, 2, 2, '#ffd43b');
  box(3, 13, 1, 1, '#ced4da');
  box(18, 13, 1, 1, '#ced4da');
  // Arms
  box(0, 13, 2, 6, '#495057');
  box(20, 13, 2, 6, '#495057');
  // Treads
  box(3, 21, 16, 3, '#212529');
  for (let x = 4; x < 18; x += 3) box(x, 22, 1, 1, '#868e96');
  return c;
}
export const BOLTZ = makeBoltz();

// --- Team captains: fruity blobs with a leaf on top (16 x 14) ---
function makeFruit(colors, extra) {
  return makeFriend(colors, (g, inside) => {
    dots(g, '#2fbf4a', [[8, 0], [9, 0], [10, 0], [9, 1]]);
    dots(g, '#6b4226', [[7, 1]]);
    if (extra) extra(g, inside);
  });
}
export const CAPTAINS = {
  grape: makeFruit({ body: '#9b5de5', light: '#d7b8ff', dark: '#7a3fc4', outline: '#3d1466' }, (g) => dots(g, '#7a3fc4', [[3, 9], [12, 8], [2, 6]])),
  lime: makeFruit({ body: '#a3e635', light: '#ecfccb', dark: '#65a30d', outline: '#365314' }, (g) => dots(g, '#ecfccb', [[3, 9], [12, 9]])),
  berry: makeFruit({ body: '#ff4d6d', light: '#ffc2cf', dark: '#c9184a', outline: '#590d22' }, (g) => dots(g, '#ffe066', [[3, 4], [12, 3], [2, 9], [13, 10], [7, 12]])),
  lemon: makeFruit({ body: '#ffd43b', light: '#fff9db', dark: '#f0b400', outline: '#7a5200' }, (g) => dots(g, '#f0b400', [[3, 9], [12, 9]])),
};
// Team members (no leaf, plain team color)
export const MEMBERS = {
  grape: makeFriend({ body: '#b185f0', light: '#e5d4ff', dark: '#8a5ad6', outline: '#3d1466' }, () => {}),
  lime: makeFriend({ body: '#bef264', light: '#f7fee7', dark: '#84cc16', outline: '#365314' }, () => {}),
  berry: makeFriend({ body: '#ff758f', light: '#ffd6de', dark: '#e0415f', outline: '#590d22' }, () => {}),
  lemon: makeFriend({ body: '#ffe066', light: '#fffbe6', dark: '#fab005', outline: '#7a5200' }, () => {}),
};

// --- Blizz, the Skiing Champion: an icy blob with ski goggles (16 x 14) ---
export const BLIZZ = makeFriend({ body: '#a5d8ff', light: '#e7f5ff', dark: '#74c0fc', outline: '#1c3d5a' }, (g) => {
  g.fillStyle = '#1c3d5a';
  g.fillRect(2, 4, 12, 5);
  g.fillStyle = '#ff922b';
  g.fillRect(3, 5, 4, 3);
  g.fillRect(9, 5, 4, 3);
  dots(g, '#ffe8cc', [[4, 5], [10, 5]]);
});

// --- MYSTIC, the crystal wizard who lives on the secret island ---
export const MYSTIC = makeFriend({ body: '#b197fc', light: '#e5dbff', dark: '#7950f2', outline: '#3b1d8f' }, (g) => {
  dots(g, '#99e9f2', [[3, 2], [12, 3], [7, 1], [2, 10], [13, 10]]); // sparkly crystal bits
});

// --- SPARKLE the unicorn (you can ride it!) ---
export const UNICORN = outlined(makeSprite([
  '.............Y......',
  '............YY......',
  '...........rwww.....',
  '..........owwwww....',
  '..........ywwkwww...',
  '.........gwwwwwwwww.',
  '.........bwwww.wwpp.',
  '........vwwww.......',
  '..r....wwwwww.......',
  '.ro.wwwwwwwwww......',
  '.oywwwwwwwwwww......',
  '.y..wwwwwwwwwss.....',
  '....ww.ww..ww.ww....',
  '....ww.ww..ww.ww....',
  '....hh.hh..hh.hh....',
], { Y: '#ffd43b', r: '#ff6b6b', o: '#ffa94d', y: '#ffe066', g: '#69db7c', b: '#4dabf7', v: '#b197fc', w: '#ffffff', k: '#222', p: '#ffa8c5', s: '#e5dbff', h: '#b197fc' }), '#5f3dc4');

// Put a 1-pixel outline around a sprite (so a white unicorn shows up on snow!)
function outlined(sprite, color) {
  const [c, g] = makeCanvas(sprite.width + 2, sprite.height + 2);
  for (const [ox, oy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(sprite, ox, oy);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color;
  g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(sprite, 1, 1);
  return c;
}

// --- A bunny (FUN MODE has lots of them!) ---
export const BUNNY = outlined(makeSprite([
  '.p.p....',
  '.p.p....',
  '.wwww...',
  'wkwkw...',
  'wwpww..w',
  '.wwwwwww',
  '.wwwwww.',
  '.w.w.ww.',
], { w: '#f8f0e3', p: '#ffa8c5', k: '#222' }), '#3b2f3f');
export const BUNNY_BROWN = outlined(makeSprite([
  '.p.p....',
  '.p.p....',
  '.bbbb...',
  'bkbkb...',
  'bbpbb..w',
  '.bbbbbbb',
  '.bbbbbb.',
  '.b.b.bb.',
], { b: '#b07a4a', p: '#ffa8c5', k: '#222', w: '#fff' }), '#3b2f3f');

// --- More FUN MODE animals: dogs, kittens and pigeons ---
const DOG_ROWS = [
  '.......dd..',
  '......bbbb.',
  't.....bkbbk',
  '.t....bbbb.',
  '.bbbbbbbb..',
  '.bbbbbbb...',
  '.b.b..b.b..',
  '.b.b..b.b..',
];
export const DOG = outlined(makeSprite(DOG_ROWS, { b: '#c68642', d: '#7a4a24', k: '#222', t: '#c68642' }), '#3b2f3f');
export const DOG_SPOTTY = outlined(makeSprite(DOG_ROWS, { b: '#f1f3f5', d: '#222', k: '#222', t: '#f1f3f5' }), '#3b2f3f');
const KITTEN_ROWS = [
  '.....o.o.',
  '.....ooo.',
  't....kok.',
  '.t...opo.',
  '.ooooooo.',
  '.ooooooo.',
  '.o.o.o.o.',
];
export const KITTEN = outlined(makeSprite(KITTEN_ROWS, { o: '#ffa94d', k: '#222', p: '#ff8787', t: '#ffa94d' }), '#3b2f3f');
export const KITTEN_GREY = outlined(makeSprite(KITTEN_ROWS, { o: '#adb5bd', k: '#222', p: '#ff8787', t: '#adb5bd' }), '#3b2f3f');
export const PIGEON = outlined(makeSprite([
  '.....gg.',
  '....gkgy',
  '....nn..',
  '.gggggg.',
  'gggwwgg.',
  '.gggggg.',
  '...y.y..',
], { g: '#8d99ae', n: '#6a9c78', w: '#ced4da', y: '#f08c00', k: '#222' }), '#3b2f3f');

// --- Player 2: a pink blob (for 2-player games) ---
export const PLAYER2 = makeFriend({ body: '#ff70c0', light: '#ffd1ec', dark: '#e0459c', outline: '#6b0f45' }, (g) => {
  dots(g, '#000', [[5, 6], [5, 7], [11, 6], [11, 7]]);
  dots(g, '#fff', [[4, 6], [4, 7], [10, 6], [10, 7]]);
});

// --- People who lost something (see helpers.js) ---
export const PAGE = makeFriend({ body: '#c08552', light: '#e6c3a0', dark: '#9a6438', outline: '#4a2a10' }, (g) => {
  // Round glasses
  dots(g, '#222', [[3, 4], [4, 4], [5, 4], [6, 4], [3, 8], [4, 8], [5, 8], [6, 8], [9, 4], [10, 4], [11, 4], [12, 4], [9, 8], [10, 8], [11, 8], [12, 8], [7, 6], [8, 6]]);
});
export const PIP = makeFriend({ body: '#ff922b', light: '#ffd8a8', dark: '#e8590c', outline: '#7a2e00' }, (g) => dots(g, '#ffd8a8', [[2, 9], [13, 9]]));
export const CRUMB = makeFriend({ body: '#fff5f5', light: '#fff', dark: '#e9d5d5', outline: '#6b4a4a' }, (g) => dots(g, '#ff8787', [[3, 9], [12, 9]]));
export const HAL = makeFriend({ body: '#69db7c', light: '#d3f9d8', dark: '#40c057', outline: '#1b5e20' }, (g) => dots(g, '#8a5a2b', [[2, 6], [2, 7], [2, 8], [2, 9], [13, 6], [13, 7], [13, 8], [13, 9]]));
export const SHELLY = makeFriend({ body: '#38d9a9', light: '#c3fae8', dark: '#12b886', outline: '#08483a' }, (g) => dots(g, '#087f5b', [[4, 2], [8, 1], [11, 3], [3, 11], [12, 11]]));

// --- Lost things to find ---
export const ITEMS = {
  book: makeSprite(['kkkkkkk.', 'krrrrrkw', 'krryrrkw', 'krrrrrkw', 'krrrrrkw', 'kkkkkkkw', '.wwwwwww'], { k: '#5a1010', r: '#c92a2a', y: '#ffd43b', w: '#f1e3c4' }),
  ball: makeSprite(['..rrr..', '.rrrwr.', 'rrrrrwr', 'rrrrrrr', 'wwwwwww', '.rrrrr.', '..rrr..'], { r: '#e03131', w: '#fff' }),
  coconut: makeSprite(['..bbb..', '.bbbbb.', 'bbdbdbb', 'bbbbbbb', 'bbbbbbb', '.bbbbb.', '..bbb..'], { b: '#7a4a24', d: '#3b2210' }),
  map: makeSprite(['ppppppppp', 'pqqpppqqp', 'ppqqpqqpp', 'pppqqqppp', 'pqqpppxpp', 'ppqqppppp', 'ppppppppp'], { p: '#f1e3c4', q: '#8a5a2b', x: '#e03131' }),
  glasses: makeSprite(['kkkk.kkkk', 'kbbkkkbbk', 'kbbk.kbbk', '.kk...kk.'], { k: '#222', b: '#4dabf7' }),
};

// --- Hats you can wear (from the hat shop in Blob City) ---
export const HATS = {
  party: { name: 'PARTY HAT', unlock: (game) => game.funMode, sprite: makeSprite(['...y....', '...p....', '..pbp...', '..ppp...', '.pyppp..', '.ppppb..', 'pbpppppp'], { p: '#f783ac', b: '#4dabf7', y: '#ffd43b' }) },
  cap: { name: 'CAP', sprite: makeSprite(['..rrrr....', '.rrrrrr...', '.rrrrrrrrr'], { r: '#1c7ed6' }) },
  tophat: { name: 'TOP HAT', sprite: makeSprite(['..kkkk..', '..kkkk..', '..kkkk..', '..rrrr..', '..kkkk..', 'kkkkkkkk'], { k: '#222', r: '#c92a2a' }) },
  wizard: { name: 'WIZARD HAT', sprite: makeSprite(['....p....', '...ppp...', '...pyp...', '..ppppp..', '..ppppp..', '.pppyppp.', '.ppppppp.', 'ppppppppp'], { p: '#5f3dc4', y: '#ffd43b' }) },
  flower: { name: 'FLOWER', sprite: makeSprite(['..p..', '.ppp.', 'ppypp', '.ppp.', '..g..'], { p: '#ff4fa3', y: '#ffd43b', g: '#2fbf4a' }) },
  viking: { name: 'VIKING HELMET', sprite: makeSprite(['w..........w', 'w..........w', 'ww.gggggg.ww', '.wggggggggw.', '.gggggggggg.', 'yyyyyyyyyyyy'], { w: '#f1e3c4', g: '#868e96', y: '#b8860b' }) },
  halo: { name: 'HELPER HALO', unlock: (game) => Object.values(game.items).filter((v) => v === 'done').length >= 5, sprite: makeSprite(['.yyyyyyy.', 'y.......y', '.yyyyyyy.', '.........', '.........'], { y: '#ffd43b' }) },
  crystal: { name: 'CRYSTAL CROWN', unlock: (game) => game.crystalCrown, sprite: makeSprite(['c...c...c', 'cc.ccc.cc', 'cwcccccwc', 'ccccpcccc', 'ccccccccc'], { c: '#66d9e8', w: '#e3fafc', p: '#cc5de8' }) },
  crown: { name: 'HERO CROWN', unlock: (game) => game.story >= 3, sprite: makeSprite(['y...y...y', 'yy.yyy.yy', 'yyyyryyyy', 'ooooooooo'], { y: '#ffd23f', o: '#b8860b', r: '#ff3b3b' }) },
  chef: { name: 'CHEF HAT', sprite: makeSprite(['.w.w.w.', 'wwwwwww', 'wwwwwww', '.wwwww.', '.wwwww.', '.ggggg.'], { w: '#fff', g: '#ced4da' }) },
};
let playerHat = null;
export function setPlayerHat(id) {
  playerHat = HATS[id] ? id : null;
}

export const GEM = makeSprite(['...w...', '..wcc..', '.wcccc.', 'wcccccd', '.ccccd.', '..ccd..', '...d...'], { c: '#3bc9db', w: '#e3fafc', d: '#1098ad' });

// Draw a character standing with its feet at (x, y).
// bounce (0..1) squishes it, like it's hopping.
// The player automatically wears the hat picked in the hat shop.
export function drawCharacter(ctx, sprite, x, y, { flip = false, bounce = 0, hop = 0, crown = false, hat = null, shadow = true } = {}) {
  if (shadow) drawShadow(ctx, x, y, sprite.width + 2);
  const scaleX = 1 + bounce * 0.12;
  const scaleY = 1 - bounce * 0.12;
  const top = y - hop;
  drawSprite(ctx, sprite, x, top, { flip, scaleX, scaleY });
  const head = top - Math.round(sprite.height * scaleY);
  if (crown) drawSprite(ctx, CROWN, x, head + 2);
  const wear = hat || (sprite === PLAYER ? playerHat : null);
  if (wear && HATS[wear]) drawSprite(ctx, HATS[wear].sprite, x, head + 3, { flip });
}

// ---------- Pet slimes (see pet.js) ----------
export const PET_COLORS = {
  pink: { name: 'PINK', body: '#ff8cc6', light: '#ffd6ec', dark: '#e0559c', outline: '#6b0f45' },
  blue: { name: 'BLUE', body: '#4dabf7', light: '#c5e4ff', dark: '#1c7ed6', outline: '#0b3a66' },
  yellow: { name: 'YELLOW', body: '#ffd43b', light: '#fff3bf', dark: '#f59f00', outline: '#6b4400' },
  purple: { name: 'PURPLE', body: '#b197fc', light: '#e5dbff', dark: '#7950f2', outline: '#3b1d8f' },
};
// A cute baby slime with big shiny eyes and rosy cheeks
export const PET_SPRITES = Object.fromEntries(Object.entries(PET_COLORS).map(([id, c]) => [id, makeFriend(c, (g) => {
  dots(g, '#fff', [[5, 5], [11, 5]]); // shine in the eyes
  dots(g, '#ff6b9d', [[2, 8], [3, 8], [12, 8], [13, 8]]); // rosy cheeks
})]));

// The glowing egg that hatches into your pet (9 x 11)
export const EGG = outlined(makeSprite([
  '...www...',
  '..wwwww..',
  '.wwwpwww.',
  '.wwppwww.',
  'wwwwwwbww',
  'wwwwwbbbw',
  'wpwwwwbww',
  'wppwwwwww',
  'wwwwwwwww',
  '.wwwwwww.',
  '..wwwww..',
], { w: '#fff9db', p: '#f783ac', b: '#74c0fc' }), '#5c4a1f');

// A juicy berry snack (7 x 8)
export const BERRY = outlined(makeSprite([
  '...gg..',
  '..g....',
  '.rrrrr.',
  'rrwrrrr',
  'rrrrrrr',
  'rrrrrrr',
  '.rrrrr.',
  '..rrr..',
], { r: '#ff3b5c', w: '#ffc9d3', g: '#2f9e44' }), '#5c0f1f');
