// Slime Island: walk around, talk to champions and start challenges.
import { input } from '../input.js';
import { PLAYER, BIG_GOO, STONY, MUSHROOM, MEDAL, drawCharacter } from '../sprites.js';
import { VIEW, makeCanvas, pixelEllipse, drawText, seededRandom } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

const W = 1024, H = 768; // size of the whole island map in pixels
const CX = W / 2, CY = H / 2;

// How far the coast is from the middle in a direction. sin/cos make it wobbly.
function edgeRadius(a) {
  return 420 + 35 * Math.sin(a * 3) + 22 * Math.cos(a * 5 + 1);
}
// Less than 0 = on land, more than 0 = in the sea
function coastDistance(x, y) {
  const dx = x - CX, dy = (y - CY) / 0.72;
  return Math.hypot(dx, dy) - edgeRadius(Math.atan2(dy, dx));
}
const isOnLand = (x, y) => coastDistance(x, y) < 0;

const SPOTS = [
  { id: 'race', name: 'RUNNING RACE', color: '#ff6b6b', x: CX - 230, y: CY - 90 },
  { id: 'rocks', name: 'ROCK JUMPING', color: '#a1887f', x: CX + 220, y: CY - 100 },
  { id: 'dance', name: 'DANCING', color: '#c77dff', x: CX, y: CY + 170 },
];

const CHAMPIONS = [
  { id: 'race', name: 'BIG GOO', sprite: BIG_GOO, x: SPOTS[0].x + 34, y: SPOTS[0].y - 2 },
  { id: 'rocks', name: 'STONY', sprite: STONY, x: SPOTS[1].x + 34, y: SPOTS[1].y - 2 },
];

function talkLines(id, medals) {
  if (id === 'race') {
    return medals.race
      ? ['You beat me last time... but I have been training!', 'Rematch? Here we go!']
      : ["I'm BIG GOO, the fastest slime on the island!", 'Nobody has EVER beaten me in a race.', 'Press SPACE to jump over puddles and rocks. Ready? GO!'];
  }
  return medals.rocks
    ? ['Yo, champ. Back for more hopping?', "Let's see if you can do it again!"]
    : ["Name's STONY. I'm the Rock Jumping Champion.", 'Hop across the slime river from rock to rock. Some rocks sink, so keep moving!', 'Use the ARROWS to move and SPACE to jump. Beat my time!'];
}

function buildMap() {
  const [c, g] = makeCanvas(W, H);
  const rand = seededRandom(7);
  const speck = (color, px, py, n) => {
    g.fillStyle = color;
    for (let i = 0; i < n; i++) g.fillRect(px + Math.floor(rand() * 15), py + Math.floor(rand() * 15), 1 + (rand() < 0.5 ? 1 : 0), 1);
  };
  // Tiles: grass, sand or water
  for (let ty = 0; ty < H / 16; ty++) {
    for (let tx = 0; tx < W / 16; tx++) {
      const px = tx * 16, py = ty * 16;
      const d = coastDistance(px + 8, py + 8);
      if (d < 0) {
        g.fillStyle = '#8bd450';
        g.fillRect(px, py, 16, 16);
        speck('#6fbf3a', px, py, 4);
        speck('#b2ef7a', px, py, 1);
      } else if (d < 22) {
        g.fillStyle = '#f3e2a1';
        g.fillRect(px, py, 16, 16);
        speck('#d9c47e', px, py, 3);
      } else {
        g.fillStyle = '#3a9bd8';
        g.fillRect(px, py, 16, 16);
        speck('#5db4e8', px, py, 2);
      }
    }
  }
  const freeSpot = () => {
    while (true) {
      const x = 40 + rand() * (W - 80), y = 40 + rand() * (H - 80);
      if (coastDistance(x, y) < -30 && SPOTS.every((s) => Math.hypot(s.x - x, s.y - y) > 70) && Math.hypot(CX - x, CY + 30 - y) > 40) return { x, y };
    }
  };
  // Slime puddles
  for (let i = 0; i < 18; i++) {
    const { x, y } = freeSpot();
    const r = 8 + Math.floor(rand() * 12);
    pixelEllipse(g, x, y, r, Math.ceil(r / 2), '#4f9e2b');
    pixelEllipse(g, x, y - 1, r - 2, Math.ceil(r / 2) - 1, '#66c23a');
    pixelEllipse(g, x - r / 3, y - r / 5, Math.ceil(r / 4), 1, '#c6f59a');
  }
  // Challenge pads
  for (const s of SPOTS) {
    pixelEllipse(g, s.x, s.y + 2, 24, 11, 'rgba(0,0,0,0.25)');
    pixelEllipse(g, s.x, s.y, 24, 11, '#fff');
    pixelEllipse(g, s.x, s.y, 22, 9, s.color);
  }
  // Mushrooms
  for (let i = 0; i < 20; i++) {
    const { x, y } = freeSpot();
    g.drawImage(MUSHROOM, Math.round(x), Math.round(y));
  }
  return c;
}

export function createIsland(game) {
  const map = buildMap();
  const rand = seededRandom(99);
  const sparkles = [];
  while (sparkles.length < 50) {
    const x = rand() * W, y = rand() * H;
    if (coastDistance(x, y) > 30) sparkles.push({ x: Math.round(x), y: Math.round(y), phase: rand() * 2 });
  }

  const blob = { x: CX, y: CY + 30, facing: 1, moving: false, anim: 0 };
  let dialog = null;
  let time = 0;

  function nearbyThing() {
    const champ = CHAMPIONS.find((c) => Math.hypot(c.x - blob.x, c.y - blob.y) < 30);
    if (champ) return { kind: 'champ', champ };
    const spot = SPOTS.find((s) => Math.hypot((s.x - blob.x) / 24, (s.y - blob.y) / 11) < 1);
    if (spot) return { kind: 'spot', spot };
    return null;
  }

  function interact(thing) {
    const id = thing.kind === 'champ' ? thing.champ.id : thing.spot.id;
    if (id === 'dance') {
      dialog = createDialog('SIGN', ['DANCING: Coming soon!']);
      return;
    }
    const champ = CHAMPIONS.find((c) => c.id === id);
    dialog = createDialog(champ.name, talkLines(id, game.medals), () => game.startChallenge(id));
  }

  return {
    enter() {
      dialog = null;
    },

    update(dt) {
      time += dt;
      if (dialog && !dialog.done) {
        updateDialog(dialog, dt);
        blob.moving = false;
        return;
      }

      let dx = 0, dy = 0;
      if (input.left()) dx -= 1;
      if (input.right()) dx += 1;
      if (input.up()) dy -= 1;
      if (input.down()) dy += 1;
      blob.moving = dx !== 0 || dy !== 0;
      if (blob.moving) {
        const len = Math.hypot(dx, dy);
        const nx = blob.x + (dx / len) * 80 * dt;
        const ny = blob.y + (dy / len) * 80 * dt;
        if (isOnLand(nx, blob.y)) blob.x = nx; // slime blobs can't swim!
        if (isOnLand(blob.x, ny)) blob.y = ny;
        if (dx !== 0) blob.facing = dx;
        blob.anim += dt * 12;
      }

      const thing = nearbyThing();
      if (thing && input.justPressed('Space')) interact(thing);
    },

    draw(ctx) {
      const camX = Math.round(Math.max(0, Math.min(W - VIEW.width, blob.x - VIEW.width / 2)));
      const camY = Math.round(Math.max(0, Math.min(H - VIEW.height, blob.y - VIEW.height / 2)));
      ctx.save();
      ctx.translate(-camX, -camY);
      ctx.drawImage(map, 0, 0);

      // Twinkly water
      ctx.fillStyle = '#e8f7ff';
      for (const s of sparkles) if ((time + s.phase) % 2 < 0.25) ctx.fillRect(s.x, s.y, 2, 1);

      // Characters, sorted so the one lower on screen is drawn in front
      const people = [
        ...CHAMPIONS.map((c) => ({
          y: c.y,
          draw: () => drawCharacter(ctx, c.sprite, c.x, c.y, { flip: true, bounce: (Math.sin(time * 4) + 1) / 4, crown: !game.medals[c.id] }),
        })),
        {
          y: blob.y,
          draw: () => {
            const b = blob.moving ? Math.abs(Math.sin(blob.anim)) : (Math.sin(time * 3) + 1) / 8;
            drawCharacter(ctx, PLAYER, blob.x, blob.y, { flip: blob.facing < 0, bounce: b, hop: blob.moving ? b * 3 : 0 });
          },
        },
      ];
      people.sort((a, b) => a.y - b.y).forEach((p) => p.draw());

      // Signs over the challenge pads
      for (const s of SPOTS) drawText(ctx, s.name, s.x, s.y - 34, { align: 'center', color: '#ffec27' });
      ctx.restore();

      // Screen text
      drawText(ctx, 'SLIME ISLAND', 6, 6, { color: '#a6ffb0' });
      const count = Object.values(game.medals).filter(Boolean).length;
      ctx.drawImage(MEDAL, VIEW.width - 52, 5);
      drawText(ctx, `${count}/3`, VIEW.width - 42, 6);
      drawText(ctx, 'M: MUSIC', VIEW.width - 70, VIEW.height - 12, { color: '#ccc' });

      if (dialog && !dialog.done) {
        drawDialog(ctx, dialog);
      } else {
        const thing = nearbyThing();
        if (thing) {
          const label = thing.kind === 'champ' ? `SPACE: TALK TO ${thing.champ.name}` : `SPACE: ${thing.spot.name}`;
          drawText(ctx, label, VIEW.width / 2, VIEW.height - 28, { align: 'center' });
        }
      }
    },
  };
}
