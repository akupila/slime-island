// All the islands! Each one has its own colors, decorations and characters.
import { BIG_GOO, STONY, JELLY, FROSTY, EMBER, COCO, MAX, MUSHROOM, PINE, PALM, ROCK } from './sprites.js';
import { pixelEllipse } from './pixel.js';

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

const slime = {
  id: 'slime',
  doors: [{ x: DOJO.x, y: DOJO.y + 2, label: 'ENTER DOJO', sign: 'DOJO', goes: 'dojo' }],
  name: 'SLIME ISLAND',
  hudColor: '#a6ffb0',
  size: 420,
  wobble: [0.083, 0, 0.052, 1],
  dockAngle: Math.PI / 2 + 0.35,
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
  size: 300,
  wobble: [0.06, 2, 0.05, 0],
  dockAngle: Math.PI / 2,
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
  size: 300,
  wobble: [0.08, 1, 0.06, 3],
  dockAngle: Math.PI / 2 - 0.3,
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
  size: 300,
  wobble: [0.1, 4, 0.04, 2],
  beachSize: 50,
  dockAngle: Math.PI / 2 + 0.2,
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
  size: 310,
  wobble: [0.02, 0, 0.02, 1],
  dockAngle: Math.PI / 2 + 0.45,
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
    // Buildings
    const placed = [];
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

export const ISLANDS = { slime, snowy, volcano, tropical, city };
