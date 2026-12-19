// All the islands! Each one has its own colors, decorations and characters.
import { MYSTIC, BLIZZ, BOLTZ, BIG_GOO, STONY, JELLY, FROSTY, EMBER, COCO, MAX, MUSHROOM, PINE, PALM, ROCK } from './sprites.js';
import { pixelEllipse } from './pixel.js';
import { boltzTalk } from './story.js';
import { drawScoreboard, BOARD_W, BOARD_H } from './scoreboard.js';

export const MAP_W = 1024;
export const MAP_H = 768;
export const CX = MAP_W / 2;
export const CY = MAP_H / 2;

// ---------- Slime Island (the biggest one) ----------
const SLIME_SPOTS = [
  { id: 'race', name: 'RUNNING RACE', color: '#ff6b6b', x: CX - 230, y: CY - 90 },
  { id: 'rocks', name: 'ROCK JUMPING', color: '#a1887f', x: CX + 220, y: CY - 100 },
  { id: 'dance', name: 'DANCING', color: '#c77dff', x: CX, y: CY + 170 },
];

const DOJO = { x: CX, y: CY - 160 }; // bottom-middle of the dojo building

const BOARD = { x: CX - BOARD_W / 2, y: CY + 6 }; // the big team scoreboard

const slime = {
  id: 'slime',
  caveGlow: '#7dff8a',
  doors: [
    { x: DOJO.x, y: DOJO.y + 2, label: 'ENTER DOJO', sign: 'DOJO', goes: 'dojo' },
  ],
  keepClear: [{ x: CX, y: BOARD.y + 40, r: 80 }],
  drawExtras(ctx, game, time) {
    // Posts and the scoreboard
    ctx.fillStyle = '#5e3818';
    ctx.fillRect(Math.round(BOARD.x + 10), Math.round(BOARD.y + BOARD_H), 4, 14);
    ctx.fillRect(Math.round(BOARD.x + BOARD_W - 14), Math.round(BOARD.y + BOARD_H), 4, 14);
    drawScoreboard(ctx, game, BOARD.x, BOARD.y, time);
  },
  name: 'SLIME ISLAND',
  hudColor: '#a6ffb0',
  size: 420,
  wobble: [0.083, 0, 0.052, 1],
  land: ['#8bd450', '#6fbf3a', '#b2ef7a'],
  beach: ['#f3e2a1', '#d9c47e'],
  water: ['#3a9bd8', '#5db4e8'],
  tempo: 150,
  spots: SLIME_SPOTS,
  people: [
    {
      name: 'BIG GOO', sprite: BIG_GOO, x: SLIME_SPOTS[0].x + 34, y: SLIME_SPOTS[0].y - 2, challenge: 'race',
      lines: (medals) => medals.race
        ? ['You beat me last time... but I have been training!', 'Rematch? Here we go!']
        : ["I'm BIG GOO, the fastest slime on the island!", 'Nobody has EVER beaten me in a race.', 'Press SPACE to jump over puddles and rocks. Ready? GO!'],
    },
    {
      name: 'STONY', sprite: STONY, x: SLIME_SPOTS[1].x + 34, y: SLIME_SPOTS[1].y - 2, challenge: 'rocks',
      lines: (medals) => medals.rocks
        ? ['Yo, champ. Back for more hopping?', "Let's see if you can do it again!"]
        : ["Name's STONY. I'm the Rock Jumping Champion.", 'Hop across the slime river from rock to rock. Brown cracked rocks sink, so keep moving!', 'Use the ARROWS to move and SPACE to jump. Beat my time!'],
    },
    {
      name: 'JELLY', sprite: JELLY, x: SLIME_SPOTS[2].x + 34, y: SLIME_SPOTS[2].y - 2, challenge: 'dance',
      lines: (medals) => medals.dance
        ? ['Ready to boogie again? Let\'s go!']
        : ["Hiii! I'm JELLY, the Dancing Champion!", 'Arrows float up the screen. Press the same arrow key when it touches the top!', 'Feel the beat! Ready?'],
    },
  ],
  decorate({ g, rand, freeSpot, addSolid }) {
    addSolid((x, y) => x > BOARD.x - 4 && x < BOARD.x + BOARD_W + 4 && y > BOARD.y && y < BOARD.y + BOARD_H + 16);
    drawDojo(g);
    addSolid((x, y) => x > DOJO.x - 46 && x < DOJO.x + 46 && y > DOJO.y - 60 && y < DOJO.y + 4 && !(Math.abs(x - DOJO.x) < 8 && y > DOJO.y - 2));
    for (let i = 0; i < 18; i++) {
      const { x, y } = freeSpot(30);
      const r = 8 + Math.floor(rand() * 12);
      pixelEllipse(g, x, y, r, Math.ceil(r / 2), '#4f9e2b');
      pixelEllipse(g, x, y - 1, r - 2, Math.ceil(r / 2) - 1, '#66c23a');
      pixelEllipse(g, x - r / 3, y - r / 5, Math.ceil(r / 4), 1, '#c6f59a');
    }
    for (let i = 0; i < 20; i++) {
      const { x, y } = freeSpot(30);
      g.drawImage(MUSHROOM, Math.round(x), Math.round(y));
    }
  },
};

// A small clubhouse in the team's colors. (x, b) = bottom-middle
export function drawClubhouse(g, x, b, team) {
  g.fillStyle = 'rgba(0,0,0,0.2)';
  g.fillRect(x - 30, b - 2, 60, 5);
  // Walls
  g.fillStyle = '#3b2210';
  g.fillRect(x - 27, b - 31, 54, 30);
  g.fillStyle = team.light;
  g.fillRect(x - 26, b - 30, 52, 28);
  // Windows
  g.fillStyle = '#3b2210';
  g.fillRect(x - 21, b - 24, 10, 9);
  g.fillRect(x + 11, b - 24, 10, 9);
  g.fillStyle = '#a5d8ff';
  g.fillRect(x - 20, b - 23, 8, 7);
  g.fillRect(x + 12, b - 23, 8, 7);
  // Door
  g.fillStyle = '#3b2210';
  g.fillRect(x - 6, b - 18, 12, 17);
  g.fillStyle = '#ffd43b';
  g.fillRect(x + 3, b - 10, 1, 2);
  // Roof (a triangle made of rows)
  for (let i = 0; i < 14; i++) {
    const half = 32 - i * 2;
    g.fillStyle = i === 0 ? '#3b2210' : team.color;
    g.fillRect(x - half, b - 31 - i, half * 2, 1);
  }
  // Flag
  g.fillStyle = '#5e3818';
  g.fillRect(x + 1, b - 56, 1, 12);
  g.fillStyle = team.color;
  g.fillRect(x + 2, b - 56, 9, 6);
}

// The dojo building: paper walls, wooden beams, red pillars and a dark curvy roof
function drawDojo(g) {
  const x = DOJO.x, b = DOJO.y;
  // Shadow and stone steps
  g.fillStyle = 'rgba(0,0,0,0.2)';
  g.fillRect(x - 42, b - 2, 84, 6);
  g.fillStyle = '#9a9a9a';
  g.fillRect(x - 12, b - 2, 24, 4);
  // Walls
  g.fillStyle = '#f1e3c4';
  g.fillRect(x - 36, b - 34, 72, 32);
  g.fillStyle = '#8a5a2b';
  for (let wx = x - 36; wx <= x + 34; wx += 12) g.fillRect(wx, b - 34, 2, 32);
  g.fillRect(x - 36, b - 20, 72, 2);
  // Red pillars
  g.fillStyle = '#c92a2a';
  g.fillRect(x - 40, b - 36, 5, 34);
  g.fillRect(x + 35, b - 36, 5, 34);
  // Door
  g.fillStyle = '#3b2210';
  g.fillRect(x - 8, b - 22, 16, 20);
  g.fillStyle = '#1f1208';
  g.fillRect(x - 6, b - 20, 12, 18);
  // Lower roof with curled-up corners
  g.fillStyle = '#2b2d42';
  g.fillRect(x - 46, b - 44, 92, 9);
  g.fillRect(x - 50, b - 48, 6, 6);
  g.fillRect(x + 44, b - 48, 6, 6);
  g.fillStyle = '#4a4e69';
  g.fillRect(x - 46, b - 44, 92, 2);
  // Upper wall and roof
  g.fillStyle = '#f1e3c4';
  g.fillRect(x - 24, b - 52, 48, 8);
  g.fillStyle = '#8a5a2b';
  g.fillRect(x - 24, b - 52, 48, 1);
  g.fillStyle = '#2b2d42';
  g.fillRect(x - 32, b - 62, 64, 10);
  g.fillRect(x - 36, b - 66, 6, 6);
  g.fillRect(x + 30, b - 66, 6, 6);
  g.fillStyle = '#4a4e69';
  g.fillRect(x - 32, b - 62, 64, 2);
  // Gold sign over the door
  g.fillStyle = '#ffd43b';
  g.fillRect(x - 10, b - 32, 20, 7);
  g.fillStyle = '#b8860b';
  g.fillRect(x - 7, b - 30, 14, 1);
  g.fillRect(x - 7, b - 28, 14, 1);
}

// ---------- Snowy Island ----------
const snowy = {
  id: 'snowy',
  name: 'SNOWY ISLAND',
  hudColor: '#d0ebff',
  base: { team: 'lemon', x: CX + 100, y: CY - 50 },
  caveGlow: '#a5d8ff',
  size: 300,
  wobble: [0.06, 2, 0.05, 0],
  land: ['#f4f8ff', '#dbe6f5', '#ffffff'],
  beach: ['#bfe6ff', '#9fd4f5'],
  water: ['#2b6cb0', '#4f8fd0'],
  tempo: 135,
  spots: [{ id: 'snow', name: 'SNOWBALL FIGHT', color: '#74c0fc', x: CX - 74, y: CY + 20 }],
  people: [
    {
      name: 'FROSTY', sprite: FROSTY, x: CX - 40, y: CY + 20, challenge: 'snow',
      lines: (medals) => medals.snow
        ? ['Back for more snowballs? Bring it on!']
        : ['Brrr! Welcome to SNOWY ISLAND!', "I'm FROSTY, the Snowball Fight Champion!", 'ARROWS to move, SPACE to throw. First to 7 hits wins!'],
    },
  ],
  decorate({ g, rand, freeSpot, addSolid }) {
    for (let i = 0; i < 6; i++) {
      const { x, y } = freeSpot(40);
      const r = 14 + Math.floor(rand() * 14);
      pixelEllipse(g, x, y, r, Math.ceil(r / 2), '#a9dcff');
      pixelEllipse(g, x - r / 3, y - r / 6, Math.ceil(r / 3), 1, '#fff');
    }
    for (let i = 0; i < 26; i++) {
      const { x, y } = freeSpot(20);
      g.drawImage(PINE, Math.round(x - 5), Math.round(y - 14));
      addSolid((px, py) => Math.hypot(px - x, (py - y) * 2) < 7);
    }
  },
  // Falling snow on top of everything
  animateScreen(ctx, time, view) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) {
      const x = (i * 73 + Math.sin(time + i) * 8 + time * 10) % view.width;
      const y = (i * 41 + time * (20 + (i % 5) * 6)) % view.height;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  },
};

// ---------- Volcano Island ----------
const VOLCANO = { x: CX, top: CY - 150, base: CY - 30, topHalf: 16, baseHalf: 85 };
const volcanoHalf = (y) => VOLCANO.topHalf + ((y - VOLCANO.top) / (VOLCANO.base - VOLCANO.top)) * (VOLCANO.baseHalf - VOLCANO.topHalf);

const volcano = {
  id: 'volcano',
  name: 'VOLCANO ISLAND',
  hudColor: '#ffa94d',
  base: { team: 'berry', x: CX - 150, y: CY + 40 },
  caveGlow: '#ff922b',
  size: 300,
  wobble: [0.08, 1, 0.06, 3],
  land: ['#5a3a2e', '#4a2e24', '#6e4a3a'],
  beach: ['#2b2b2b', '#444'],
  water: ['#1f5f8b', '#3a7cab'],
  tempo: 165,
  spots: [{ id: 'lava', name: 'LAVA DODGE', color: '#ff6a00', x: CX + 36, y: CY + 40 }],
  people: [
    {
      name: 'EMBER', sprite: EMBER, x: CX + 70, y: CY + 40, challenge: 'lava',
      lines: (medals) => medals.lava
        ? ['The volcano is grumbling again... Ready to dodge?']
        : ['Hey! Careful, the lava is HOT!', "I'm EMBER, the Lava Dodge Champion.", 'The volcano spits lava balls. Watch the red shadows and dodge! Can you last longer than me?'],
    },
  ],
  decorate({ g, rand, freeSpot, addSolid }) {
    // The big volcano
    for (let y = VOLCANO.top; y < VOLCANO.base; y++) {
      const half = Math.round(volcanoHalf(y));
      g.fillStyle = '#2e1a12';
      g.fillRect(VOLCANO.x - half - 1, y, half * 2 + 2, 1);
      g.fillStyle = y % 7 === 0 ? '#5e3a2a' : '#6b4231';
      g.fillRect(VOLCANO.x - half, y, half * 2, 1);
      g.fillStyle = '#7d5240';
      g.fillRect(VOLCANO.x - half, y, Math.round(half * 0.5), 1);
    }
    // Crater and a lava stream
    g.fillStyle = '#ff6a00';
    g.fillRect(VOLCANO.x - 14, VOLCANO.top, 28, 3);
    g.fillStyle = '#ffd43b';
    g.fillRect(VOLCANO.x - 8, VOLCANO.top, 16, 1);
    for (let y = VOLCANO.top + 3; y < VOLCANO.top + 70; y++) {
      const wiggle = Math.round(Math.sin(y * 0.15) * 4);
      g.fillStyle = '#ff6a00';
      g.fillRect(VOLCANO.x + wiggle - 2, y, 4, 1);
      g.fillStyle = '#ffd43b';
      g.fillRect(VOLCANO.x + wiggle - 1, y, 1, 1);
    }
    addSolid((x, y) => y > VOLCANO.top && y < VOLCANO.base + 4 && Math.abs(x - VOLCANO.x) < volcanoHalf(y));

    // Lava pools
    for (let i = 0; i < 7; i++) {
      const { x, y } = freeSpot(40, (px, py) => py > VOLCANO.base + 30);
      const r = 10 + Math.floor(rand() * 10);
      pixelEllipse(g, x, y, r + 2, Math.ceil(r / 2) + 1, '#2e1a12');
      pixelEllipse(g, x, y, r, Math.ceil(r / 2), '#ff6a00');
      pixelEllipse(g, x, y, r - 4, Math.max(1, Math.ceil(r / 2) - 2), '#ffa94d');
      addSolid((px, py) => Math.hypot((px - x) / (r + 3), (py - y) / (r / 2 + 3)) < 1);
    }
    // Rocks
    for (let i = 0; i < 12; i++) {
      const { x, y } = freeSpot(20, (px, py) => py > VOLCANO.base + 10);
      g.drawImage(ROCK, Math.round(x - 6), Math.round(y - 8));
      addSolid((px, py) => Math.hypot(px - x, (py - y + 3) * 2) < 8);
    }
  },
  // Smoke puffs coming out of the volcano
  animate(ctx, time) {
    for (let i = 0; i < 5; i++) {
      const t = (time * 0.4 + i / 5) % 1;
      const size = 4 + Math.round(t * 10);
      ctx.fillStyle = `rgba(120,120,120,${0.8 - t * 0.8})`;
      ctx.fillRect(Math.round(VOLCANO.x - size / 2 + Math.sin(t * 6 + i) * 6), Math.round(VOLCANO.top - 6 - t * 60), size, size);
    }
  },
};

// ---------- Tropical Island ----------
const tropical = {
  id: 'tropical',
  name: 'TROPICAL ISLAND',
  hudColor: '#ffe066',
  base: { team: 'lime', x: CX - 110, y: CY + 70 },
  caveGlow: '#63e6be',
  size: 300,
  wobble: [0.1, 4, 0.04, 2],
  beachSize: 50,
  land: ['#6fd36b', '#58c058', '#9be79a'],
  beach: ['#ffe8a3', '#f2d27a'],
  water: ['#22b8c9', '#6fe0e8'],
  tempo: 140,
  spots: [{ id: 'surf', name: 'SURFING', color: '#22b8c9', x: CX - 4, y: CY - 20 }],
  people: [
    {
      name: 'COCO', sprite: COCO, x: CX + 30, y: CY - 20, challenge: 'surf',
      lines: (medals) => medals.surf
        ? ['Surf is up, dude! Ready to ride?']
        : ['Aloha! Welcome to TROPICAL ISLAND!', "I'm COCO, the Surfing Champion!", 'Press SPACE to jump off the wave. Hold LEFT or RIGHT to flip, and let go to land upright!'],
    },
  ],
  decorate({ g, rand, freeSpot, addSolid }) {
    for (let i = 0; i < 22; i++) {
      const { x, y } = freeSpot(20);
      g.drawImage(PALM, Math.round(x - 7), Math.round(y - 15));
      addSolid((px, py) => Math.hypot(px - (x - 2), (py - y) * 2) < 5);
    }
    // Flowers
    for (let i = 0; i < 60; i++) {
      const { x, y } = freeSpot(10);
      g.fillStyle = ['#ff4fa3', '#ffd43b', '#fff', '#ff6b6b'][i % 4];
      g.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
  },
};

// ---------- Blob City ----------
const ROAD = 10; // half the road width
const city = {
  id: 'city',
  name: 'BLOB CITY',
  hudColor: '#ced4da',
  caveGlow: '#ffd43b',
  doors: [{ x: CX - 90, y: CY + 82, label: 'ENTER HAT SHOP', sign: 'HATS', signY: 62, signColor: '#ff70c0', goes: 'hats' }],
  size: 310,
  wobble: [0.02, 0, 0.02, 1],
  land: ['#a5abb1', '#969ca3', '#b6bcc2'],
  beach: ['#d0d4d8', '#bfc4c9'],
  water: ['#3a7ca5', '#5a9cc5'],
  tempo: 155,
  spots: [{ id: 'hoops', name: 'BASKETBALL', color: '#ff8c2b', x: CX + 30, y: CY + 54 }],
  people: [
    {
      name: 'MAX', sprite: MAX, x: CX + 64, y: CY + 54, challenge: 'hoops',
      lines: (medals) => medals.hoops
        ? ['Wanna shoot some more hoops?']
        : ['Welcome to BLOB CITY!', "I'm MAX, the Basketball Champion!", 'Hold SPACE to power up, let go to shoot. You get 10 shots. Beat my score!'],
    },
    // The robot from the story (only here until you beat him)
    { name: 'BOLTZ', sprite: BOLTZ, x: CX + 70, y: CY - 50, visible: (game) => game.storyOn && (game.story === 1 || game.story === 2), talk: (game) => boltzTalk(game) },
  ],
  decorate({ g, rand, coast, freeSpot, addSolid }) {
    // Pavement lines
    g.fillStyle = '#8c9298';
    for (let y = 0; y < MAP_H; y += 16) for (let x = 0; x < MAP_W; x += 16) if (coast(x + 8, y + 8) < 0) {
      g.fillRect(x, y, 16, 1);
      g.fillRect(x, y, 1, 16);
    }
    // Two big roads crossing in the middle
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x += 2) {
      if (coast(x, y) > -4) continue;
      const onH = Math.abs(y - CY) < ROAD, onV = Math.abs(x - CX) < ROAD;
      if (!onH && !onV) continue;
      g.fillStyle = '#44474d';
      g.fillRect(x, y, 2, 1);
      if ((onH && !onV && Math.abs(y - CY) < 1 && x % 16 < 8) || (onV && !onH && Math.abs(x - CX) < 1 && y % 16 < 8)) {
        g.fillStyle = '#ffd43b';
        g.fillRect(x, y, 2, 1);
      }
    }
    // The hat shop (a fixed building, so you can always find it)
    const shop = { x1: CX - 120, x2: CX - 60, y1: CY + 34, y2: CY + 80 };
    drawShop(g, CX - 90, CY + 80);
    addSolid((px, py) => px > shop.x1 - 4 && px < shop.x2 + 4 && py > shop.y1 && py < shop.y2 + 3 && !(Math.abs(px - (CX - 90)) < 7 && py > CY + 78));
    // Buildings
    const placed = [shop];
    const colors = ['#e8590c', '#5c7cfa', '#f783ac', '#20c997', '#fab005', '#845ef7'];
    for (let tries = 0; placed.length < 12 && tries < 400; tries++) {
      const w = 30 + Math.floor(rand() * 4) * 8;
      const h = 40 + Math.floor(rand() * 5) * 10;
      const { x, y } = freeSpot(20);
      const box = { x1: x - w / 2, x2: x + w / 2, y1: y - h, y2: y };
      const clearOfRoads = box.x2 < CX - ROAD - 6 || box.x1 > CX + ROAD + 6;
      const clearOfRoadsY = box.y2 < CY - ROAD - 6 || box.y1 > CY + ROAD + 6;
      const onIsland = coast(box.x1, box.y1) < -10 && coast(box.x2, box.y1) < -10 && coast(box.x1, box.y2) < -10 && coast(box.x2, box.y2) < -10;
      const apart = placed.every((p) => box.x2 + 10 < p.x1 || box.x1 - 10 > p.x2 || box.y2 + 10 < p.y1 || box.y1 - 10 > p.y2);
      const awayFromPeople = [...this.people, ...this.spots].every((p) => p.x < box.x1 - 20 || p.x > box.x2 + 20 || p.y < box.y1 - 10 || p.y > box.y2 + 20);
      if (!(clearOfRoads && clearOfRoadsY && onIsland && apart && awayFromPeople)) continue;
      placed.push(box);
      const bx = Math.round(box.x1), by = Math.round(box.y1);
      g.fillStyle = '#212529';
      g.fillRect(bx - 1, by - 1, w + 2, h + 2);
      g.fillStyle = colors[placed.length % colors.length];
      g.fillRect(bx, by, w, h);
      g.fillStyle = 'rgba(0,0,0,0.2)';
      g.fillRect(bx, by, w, 3);
      for (let wy = by + 6; wy < by + h - 14; wy += 9) {
        for (let wx = bx + 4; wx < bx + w - 5; wx += 8) {
          g.fillStyle = rand() < 0.3 ? '#fff3bf' : '#a5d8ff';
          g.fillRect(wx, wy, 4, 5);
        }
      }
      g.fillStyle = '#5e3818';
      g.fillRect(bx + w / 2 - 3, by + h - 9, 6, 9);
      addSolid((px, py) => px > box.x1 - 6 && px < box.x2 + 6 && py > box.y1 && py < box.y2 + 3);
    }
  },
};

// A shop with a striped awning. (x, b) = bottom-middle
function drawShop(g, x, b) {
  g.fillStyle = '#212529';
  g.fillRect(x - 31, b - 47, 62, 48);
  g.fillStyle = '#ffd6e0';
  g.fillRect(x - 30, b - 46, 60, 46);
  // Big window with a hat in it
  g.fillStyle = '#a5d8ff';
  g.fillRect(x - 26, b - 26, 16, 14);
  g.fillRect(x + 10, b - 26, 16, 14);
  g.fillStyle = '#222';
  g.fillRect(x - 21, b - 20, 6, 5);
  g.fillRect(x - 23, b - 15, 10, 1);
  // Door
  g.fillStyle = '#8a5a2b';
  g.fillRect(x - 6, b - 18, 12, 18);
  // Striped awning
  for (let i = 0; i < 64; i += 8) {
    g.fillStyle = (i / 8) % 2 ? '#fff' : '#ff70c0';
    g.fillRect(x - 32 + i, b - 34, 8, 6);
  }
  g.fillStyle = '#ff70c0';
  g.fillRect(x - 30, b - 46, 60, 8);
}

// ---------- Mountain Island ----------
const PEAKS = [
  { x: CX - 130, base: CY - 10, w: 150, h: 120 },
  { x: CX + 30, base: CY - 40, w: 190, h: 160 },
  { x: CX + 170, base: CY + 10, w: 130, h: 100 },
];
const LAKE = { x: CX - 150, y: CY + 90, rx: 46, ry: 20 };

const mountain = {
  id: 'mountain',
  name: 'MOUNTAIN ISLAND',
  hudColor: '#b2f2bb',
  base: { team: 'grape', x: CX + 80, y: CY + 90 },
  size: 320,
  wobble: [0.07, 3, 0.05, 2],
  land: ['#7a9a5a', '#6a8a4a', '#8fb06e'],
  beach: ['#a5a596', '#8a8a7a'],
  water: ['#2f6f8f', '#4f8faf'],
  tempo: 140,
  caveGlow: '#e599f7',
  // A secret grove (a ring of trees with one small gap) where the UNICORN lives
  secret: { x: CX - 215, y: CY - 95 },
  spots: [{ id: 'ski', name: 'SKIING', color: '#74c0fc', x: CX - 40, y: CY + 40 }],
  people: [
    {
      name: 'BLIZZ', sprite: BLIZZ, x: CX - 6, y: CY + 38, challenge: 'ski',
      lines: (medals) => medals.ski
        ? ['The snow is perfect today. Race me down again?']
        : ["Yo! I'm BLIZZ, the Skiing Champion!", 'Ski down the mountain and go between the red and blue flags.', 'LEFT/RIGHT to steer, DOWN to go faster. Missed flags add 3 seconds!'],
    },
  ],
  keepClear: [...PEAKS.map((p) => ({ x: p.x, y: p.base - p.h / 3, r: p.w / 2 + 10 })), { x: LAKE.x, y: LAKE.y, r: LAKE.rx + 12 }],
  decorate({ g, rand, freeSpot, addSolid }) {
    // Big mountains with snowy tops
    for (const p of PEAKS) {
      const top = p.base - p.h;
      for (let y = top; y < p.base; y++) {
        const half = Math.round(((y - top) / p.h) * (p.w / 2));
        const snowy = y < top + p.h * 0.3;
        g.fillStyle = '#3d444b';
        g.fillRect(p.x - half - 1, y, half * 2 + 2, 1);
        g.fillStyle = snowy ? '#f8f9fa' : '#868e96';
        g.fillRect(p.x - half, y, half * 2, 1);
        g.fillStyle = snowy ? '#dee2e6' : '#6c757d';
        g.fillRect(p.x, y, half, 1); // shady side
      }
      // Rocky lines
      g.fillStyle = '#5c636a';
      for (let i = 0; i < 6; i++) {
        const y = Math.round(top + p.h * (0.4 + i * 0.09));
        const half = ((y - top) / p.h) * (p.w / 2);
        g.fillRect(Math.round(p.x - half * 0.6 + ((i * 13) % 20)), y, 6, 1);
      }
      addSolid((x, y) => y > top && y < p.base + 2 && Math.abs(x - p.x) < ((y - top) / p.h) * (p.w / 2));
    }
    // A blue mountain lake
    pixelEllipse(g, LAKE.x, LAKE.y, LAKE.rx + 2, LAKE.ry + 2, '#5c7c4a');
    pixelEllipse(g, LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, '#4dabf7');
    pixelEllipse(g, LAKE.x - 12, LAKE.y - 6, 10, 2, '#a5d8ff');
    addSolid((x, y) => Math.hypot((x - LAKE.x) / (LAKE.rx + 3), (y - LAKE.y) / (LAKE.ry + 3)) < 1);
    // Pine trees and boulders
    for (let i = 0; i < 24; i++) {
      const { x, y } = freeSpot(20);
      g.drawImage(PINE, Math.round(x - 5), Math.round(y - 14));
      addSolid((px, py) => Math.hypot(px - x, (py - y) * 2) < 7);
    }
    for (let i = 0; i < 10; i++) {
      const { x, y } = freeSpot(20);
      g.drawImage(ROCK, Math.round(x - 6), Math.round(y - 8));
      addSolid((px, py) => Math.hypot(px - x, (py - y + 3) * 2) < 8);
    }
    // Little flowers
    for (let i = 0; i < 40; i++) {
      const { x, y } = freeSpot(10);
      g.fillStyle = ['#fff', '#e599f7', '#ffd43b'][i % 3];
      g.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  },
};

// ---------- Crystal Island (SECRET! The bridge only appears after the secret hat code) ----------
const CRYSTAL_COLORS = [['#66d9e8', '#c5f6fa', '#1098ad'], ['#cc5de8', '#f3d9fa', '#862e9c'], ['#ff8787', '#ffe3e3', '#c92a2a'], ['#69db7c', '#d3f9d8', '#2b8a3e']];

const crystal = {
  id: 'crystal',
  hidden: true, // its bridge only appears after the secret hat code
  name: 'CRYSTAL ISLAND',
  hudColor: '#e599f7',
  size: 260,
  wobble: [0.09, 2, 0.06, 0],
  land: ['#5f3dc4', '#6741d9', '#7950f2'],
  beach: ['#d0bfff', '#b197fc'],
  water: ['#1864ab', '#1c7ed6'],
  tempo: 120,
  caveGlow: '#66d9e8',
  people: [
    {
      name: 'MYSTIC', sprite: MYSTIC, hat: 'crystal', x: CX, y: CY,
      talk: (game) => game.crystalCrown
        ? { lines: ['The crystals sing when you visit. Hmm hmm hmmm...', 'Remember: there is one more SECRET GEM hidden on this island!'] }
        : {
            lines: ['WHOA! A visitor! Nobody has found CRYSTAL ISLAND in a thousand years!', 'You cracked the SECRET HAT CODE? You must be very clever.',
              'Take this: the CRYSTAL CROWN! Only true explorers may wear it.', '+500 points for your team! Get it at the HAT SHOP any time.'],
            onDone: () => {
              game.crystalCrown = true;
              game.addPoints(500);
              game.toast('NEW SECRET HAT: CRYSTAL CROWN!');
              game.save();
            },
          },
    },
  ],
  keepClear: [{ x: CX, y: CY, r: 50 }],
  decorate({ g, rand, freeSpot, addSolid }) {
    // Big glowing crystals
    for (let i = 0; i < 26; i++) {
      const { x, y } = freeSpot(24);
      const [main, light, dark] = CRYSTAL_COLORS[i % CRYSTAL_COLORS.length];
      const h = 10 + Math.floor(rand() * 16);
      pixelEllipse(g, x, y, 9, 3, 'rgba(0,0,0,0.25)');
      for (const [ox, sh] of [[-5, 0.6], [5, 0.7], [0, 1]]) {
        const top = Math.round(y - h * sh), cx = Math.round(x + ox);
        for (let yy = top; yy < y; yy++) {
          const w = Math.min(3, Math.floor((yy - top) / 2) + 1);
          g.fillStyle = dark;
          g.fillRect(cx - w - 1, yy, w * 2 + 2, 1);
          g.fillStyle = main;
          g.fillRect(cx - w, yy, w * 2, 1);
          g.fillStyle = light;
          g.fillRect(cx - w, yy, 1, 1);
        }
      }
      addSolid((px, py) => Math.hypot(px - x, (py - y + 3) * 2) < 10);
    }
    // Glowing pools
    for (let i = 0; i < 5; i++) {
      const { x, y } = freeSpot(30);
      pixelEllipse(g, x, y, 16, 7, '#3bc9db');
      pixelEllipse(g, x, y, 13, 5, '#99e9f2');
      addSolid((px, py) => Math.hypot((px - x) / 17, (py - y) / 8) < 1);
    }
  },
  // Twinkling stars floating over the island
  animate(ctx, time) {
    for (let i = 0; i < 60; i++) {
      const x = CX + Math.sin(i * 12.9898) * 260, y = CY + Math.cos(i * 78.233) * 190;
      if ((time * 2 + i * 0.37) % 3 < 0.5) {
        ctx.fillStyle = ['#fff', '#99e9f2', '#e599f7', '#ffe066'][i % 4];
        ctx.fillRect(Math.round(x), Math.round(y - ((time * 6 + i) % 10)), 1, 1);
      }
    }
  },
};

export const ISLANDS = { slime, snowy, volcano, tropical, city, mountain, crystal };

// The world map: which island is next door, connected by a bridge.
//
//   SNOWY ---- MOUNTAIN ---- VOLCANO
//     |           |             |
//   TROPICAL -- SLIME ------- CITY ~~~ CRYSTAL (secret!)
//
export const WORLD = {
  snowy: { right: 'mountain', down: 'tropical' },
  mountain: { left: 'snowy', right: 'volcano', down: 'slime' },
  volcano: { left: 'mountain', down: 'city' },
  tropical: { up: 'snowy', right: 'slime' },
  slime: { left: 'tropical', right: 'city', up: 'mountain' },
  city: { left: 'slime', up: 'volcano', right: 'crystal' }, // the right bridge is SECRET
  crystal: { left: 'city' },
};
