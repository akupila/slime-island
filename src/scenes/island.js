// An island you can walk around on: talk to characters, start challenges, and cross bridges to other islands.
import { input } from '../input.js';
import { playSound } from '../music.js';
import { EGG, BERRY, PLAYER, MEDAL, GEM, ITEMS, UNICORN, PINE, BUNNY, BUNNY_BROWN, DOG, DOG_SPOTTY, KITTEN, KITTEN_GREY, PIGEON, drawCharacter } from '../sprites.js';
import { TEAMS, captainTalk } from '../teams.js';
import { HELPERS, helperTalk } from '../helpers.js';
import { storyGoal } from '../story.js';
import { darkness, isNight, drawNight, makeFireflies, fireflyAt, drawSkyIcon } from '../night.js';
import { EGG_ISLAND, hasPet, hasEgg, createFollower, updateFollower, drawPet, takeEgg, updateEgg, hatchEgg, feedPet } from '../pet.js';
import { VIEW, textWidth, makeCanvas, pixelEllipse, drawText, drawSprite, drawShadow, seededRandom } from '../pixel.js';
import { createDialog, updateDialog, drawDialog, createMenu, updateMenu, drawMenu } from '../dialog.js';
import { ISLANDS, WORLD, MAP_W, MAP_H, CX, CY, drawClubhouse } from '../islands.js';

const WALK_SPEED = 80;
const UNICORN_SPEED = 150; // almost twice as fast!
const FUN_SPEED = 190; // FUN MODE: super speed!
const FUN_UNICORN_SPEED = 270;
const JUMP = 170; // how hard the unicorn jumps
const GRAVITY = 520;
const GIANT_TIME = 15; // seconds you stay GIANT after eating cake
const ANIMAL_SOUNDS = { bunny: 'boing', dog: 'woof', kitten: 'meow', pigeon: 'coo', unicorn: 'neigh' };
const RAINBOW = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#b197fc'];
const BRIDGE = 12; // half the bridge width

// Where the MENU button is. On a narrow screen (a phone held upright) it moves to the bottom-left corner.
export function menuButton() {
  if (VIEW.width < 300) return { x: 3, y: VIEW.height - 17, w: 46, h: 14 };
  return { x: Math.round(VIEW.width / 2 - 23), y: 3, w: 46, h: 14 };
}

export function createIsland(game, island) {
  // --- The island's shape ---
  const [k1, p1, k2, p2] = island.wobble;
  const edge = (a) => island.size * (1 + k1 * Math.sin(a * 3 + p1) + k2 * Math.cos(a * 5 + p2));
  // Less than 0 = on land, more than 0 = in the sea
  const coast = (x, y) => {
    const dx = x - CX, dy = (y - CY) / 0.72;
    return Math.hypot(dx, dy) - edge(Math.atan2(dy, dx));
  };
  const pointOnCoast = (a, inset) => {
    const r = edge(a) - inset;
    return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r * 0.72 };
  };

  // --- Bridges to the islands next door ---
  const DIRS = { right: [1, 0], left: [-1, 0], down: [0, 1], up: [0, -1] };
  const ANGLES = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
  const bridges = Object.entries(WORLD[island.id] || {}).map(([dir, to]) => {
    const [dx, dy] = DIRS[dir];
    const land = pointOnCoast(ANGLES[dir], 36); // where the bridge meets the island
    const b = { dir, to, dx, dy, land, secret: ISLANDS[to]?.hidden || island.hidden };
    // The rectangle of planks, from the island out to the edge of the map
    if (dx) {
      const x1 = dx > 0 ? land.x : 0, x2 = dx > 0 ? MAP_W : land.x;
      Object.assign(b, { x1, x2, y1: CY - BRIDGE, y2: CY + BRIDGE });
    } else {
      const y1 = dy > 0 ? land.y : 0, y2 = dy > 0 ? MAP_H : land.y;
      Object.assign(b, { x1: CX - BRIDGE, x2: CX + BRIDGE, y1, y2 });
    }
    return b;
  });
  const bridgeOpen = (b) => !b.secret || game.secretIsland; // secret bridges need the secret hat code
  const onThisBridge = (b, x, y) => bridgeOpen(b) && x > b.x1 + 3 && x < b.x2 - 3 && y > b.y1 + 4 && y < b.y2;
  const onBridge = (x, y) => bridges.some((b) => onThisBridge(b, x, y));
  const secret = island.secret; // the unicorn grove
  let cake = null; // FUN MODE: a giant cake (placed when the map is drawn)
  let eggSpot = null; // the glowing egg (only on one island, only at night!)
  let berries = []; // snacks for your pet
  let fireflies = []; // they come out at night
  const spots = island.spots || [];
  const doors = [...(island.doors || [])]; // buildings (and caves) you can walk into
  const people = [...(island.people || [])];

  // A team base (clubhouse) with the team captain outside
  const base = island.base;
  if (base) {
    const t = TEAMS[base.team];
    doors.push({
      x: base.x, y: base.y + 2, label: `ENTER ${t.name} BASE`, sign: `TEAM ${t.name}`, signY: 56, signColor: t.color, goes: `club:${base.team}`,
      locked: (game) => (game.team !== base.team ? `TEAM ${t.name} BASE. Only team ${t.name} can go in!` : null),
    });
    people.push({ name: t.captain, sprite: t.sprite, x: base.x + 42, y: base.y, talk: (game) => captainTalk(game, base.team) });
  }

  // People who lost something live here...
  for (const h of HELPERS.filter((h) => h.island === island.id)) {
    people.push({ name: h.name, sprite: h.sprite, hat: h.hat, x: h.x, y: h.y, talk: (game) => helperTalk(game, h) });
  }
  // ...and lost things that are hidden here (placed when the map is drawn)
  const items = HELPERS.filter((h) => h.item.island === island.id).map((h) => ({ ...h.item, owner: h.name }));
  const solids = []; // functions that say "you can't walk here"
  const blocked = (x, y) => (coast(x, y) >= 0 && !onBridge(x, y)) || solids.some((s) => s(x, y));

  // --- Draw the whole map once, at the start ---
  const map = (() => {
    const [c, g] = makeCanvas(MAP_W, MAP_H);
    const rand = seededRandom(island.id.length * 1000 + 7);
    const speck = (color, px, py, n) => {
      g.fillStyle = color;
      for (let i = 0; i < n; i++) g.fillRect(px + Math.floor(rand() * 15), py + Math.floor(rand() * 15), 1 + (rand() < 0.5 ? 1 : 0), 1);
    };
    const beachSize = island.beachSize || 22;
    for (let ty = 0; ty < MAP_H / 16; ty++) {
      for (let tx = 0; tx < MAP_W / 16; tx++) {
        const px = tx * 16, py = ty * 16;
        const d = coast(px + 8, py + 8);
        const [base, s1, s2] = d < 0 ? island.land : d < beachSize ? island.beach : island.water;
        g.fillStyle = base;
        g.fillRect(px, py, 16, 16);
        speck(s1, px, py, 3);
        if (s2) speck(s2, px, py, 1);
      }
    }

    // Places where decorations are not allowed (so they don't cover people, pads or bridges)
    const keepClear = [...people, ...spots.map((s) => ({ x: s.x, y: s.y, r: 60 })), ...doors.map((d) => ({ x: d.x, y: d.y - 30, r: 70 })), ...(island.keepClear || []),
      ...bridges.flatMap((b) => [0, 30, 60].map((n) => ({ x: b.land.x - b.dx * n, y: b.land.y - b.dy * n, r: 34 }))),
      ...(secret ? [{ x: secret.x, y: secret.y, r: 60 }] : [])];
    const freeSpot = (margin, extra = () => true) => {
      for (let tries = 0; tries < 2000; tries++) {
        const x = 40 + rand() * (MAP_W - 80), y = 40 + rand() * (MAP_H - 80);
        if (coast(x, y) < -margin && keepClear.every((k) => Math.hypot(k.x - x, k.y - y) > (k.r || 40)) && extra(x, y)) return { x, y };
      }
      return { x: CX, y: CY };
    };
    if (base) {
      drawClubhouse(g, base.x, base.y, TEAMS[base.team]);
      solids.push((x, y) => Math.abs(x - base.x) < 32 && y > base.y - 42 && y < base.y + 4 && !(Math.abs(x - base.x) < 7 && y > base.y - 2));
    }
    island.decorate({ g, rand, coast, freeSpot, addSolid: (s) => solids.push(s) });

    // The secret unicorn grove: a ring of trees with one little gap at the bottom
    if (secret) {
      for (let a = 0; a < Math.PI * 2; a += 0.33) {
        if (Math.abs(a - Math.PI / 2) < 0.3) continue; // the secret way in!
        const tx = secret.x + Math.cos(a) * 34, ty = secret.y + Math.sin(a) * 22;
        g.drawImage(PINE, Math.round(tx - PINE.width / 2), Math.round(ty - PINE.height));
        solids.push((px, py) => Math.hypot(px - tx, (py - ty) * 2) < 8);
      }
      // Rainbow flowers inside
      for (let i = 0; i < 30; i++) {
        g.fillStyle = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#b197fc'][i % 6];
        g.fillRect(Math.round(secret.x - 20 + rand() * 40), Math.round(secret.y - 12 + rand() * 24), 1, 1);
      }
    }

    // A spot for the giant FUN MODE cake
    const cakeSpot = freeSpot(60, (x, y) => [[0, 0], [-30, -10], [30, -10], [0, 20]].every(([ox, oy]) => !solids.some((s) => s(x + ox, y + oy))));
    cake = { x: Math.round(cakeSpot.x), y: Math.round(cakeSpot.y) };
    keepClear.push({ x: cake.x, y: cake.y - 20, r: 50 });

    // Hide the lost things somewhere you can walk to
    for (const item of items) {
      const spot = freeSpot(40, (x, y) => [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]].every(([ox, oy]) => !solids.some((s) => s(x + ox, y + oy))));
      item.x = Math.round(spot.x);
      item.y = Math.round(spot.y);
      keepClear.push({ x: item.x, y: item.y, r: 30 });
    }

    // A secret cave, hidden somewhere on every island
    // It's near the beach and looks like a little bump in the ground, so it's hard to spot!
    const cave = freeSpot(30, (x, y) => coast(x, y) > -70 && bridges.every((b) => Math.hypot(x - b.land.x, y - b.land.y) > 150) && [[0, 0], [0, 16], [-18, -6], [18, -6], [0, -16]].every(([ox, oy]) => !solids.some((s) => s(x + ox, y + oy))));
    drawCave(g, cave.x, cave.y, island.land);
    solids.push((x, y) => Math.hypot((x - cave.x) / 15, (y - (cave.y - 8)) / 9) < 1 && !(Math.abs(x - cave.x) < 5 && y > cave.y - 4));
    doors.push({ x: cave.x, y: cave.y + 2, label: 'ENTER CAVE', goes: `cave:${island.id}` });

    // Challenge pads
    for (const s of spots) {
      pixelEllipse(g, s.x, s.y + 2, 24, 11, 'rgba(0,0,0,0.25)');
      pixelEllipse(g, s.x, s.y, 24, 11, '#fff');
      pixelEllipse(g, s.x, s.y, 22, 9, s.color);
    }

    // Night things and pet snacks (placed last, so the older things stay where they were)
    const walkable = (x, y) => [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10]].every(([ox, oy]) => !solids.some((s) => s(x + ox, y + oy)));
    if (island.id === EGG_ISLAND) {
      const e = freeSpot(50, walkable);
      eggSpot = { x: Math.round(e.x), y: Math.round(e.y) };
      keepClear.push({ x: eggSpot.x, y: eggSpot.y, r: 30 });
    }
    berries = Array.from({ length: 7 }, () => {
      const b = freeSpot(30, walkable);
      keepClear.push({ x: b.x, y: b.y, r: 30 });
      return { x: Math.round(b.x), y: Math.round(b.y), back: 0 };
    });
    fireflies = makeFireflies(16, rand, freeSpot);

    // Wooden bridges going over the water to the next island (secret ones are drawn later, once they appear)
    for (const b of bridges) if (!b.secret) drawBridge(g, b);
    return c;
  })();

  const rand = seededRandom(99);
  const sparkles = [];
  while (sparkles.length < 50) {
    const x = rand() * MAP_W, y = rand() * MAP_H;
    if (coast(x, y) > 40) sparkles.push({ x: Math.round(x), y: Math.round(y), phase: rand() * 2 });
  }

  const start = bridges[0]?.land || { x: CX, y: CY };
  const blob = { x: start.x, y: start.y, facing: 1, moving: false, anim: 0, z: 0, vz: 0 };
  const pet = createFollower(blob.x, blob.y); // your pet slime (or egg) hopping behind you

  // --- FUN MODE animals: a herd of unicorns and lots of bunnies, wandering around ---
  let herd = null, bunnies = null, confetti = null;
  let sayCooldown = 0;
  function makeAnimals() {
    const r = seededRandom(island.id.length * 77);
    const landSpot = () => {
      for (let i = 0; i < 500; i++) {
        const x = 60 + r() * (MAP_W - 120), y = 60 + r() * (MAP_H - 120);
        if (coast(x, y) < -30 && !blocked(x, y)) return { x, y };
      }
      return { x: CX, y: CY };
    };
    const animal = () => ({ ...landSpot(), dx: 0, dy: 0, turn: 0, facing: 1, t: r() * 5 });
    herd = Array.from({ length: 8 }, animal);
    // Bunnies, dogs, kittens and pigeons
    const make = (kind, n) => Array.from({ length: n }, () => ({ ...animal(), kind, alt: r() < 0.4, z: 0 }));
    bunnies = [...make('bunny', 14), ...make('dog', 4), ...make('kitten', 6), ...make('pigeon', 10)];
    confetti = Array.from({ length: 50 }, () => ({ x: r() * 600, y: r() * 260, speed: 15 + r() * 25, color: RAINBOW[Math.floor(r() * 6)] }));
  }
  function wander(a, speed, dt) {
    a.turn -= dt;
    a.t += dt;
    if (a.turn <= 0) {
      const angle = Math.random() * Math.PI * 2;
      const go = Math.random() < 0.7;
      a.dx = go ? Math.cos(angle) : 0;
      a.dy = go ? Math.sin(angle) : 0;
      a.turn = 1 + Math.random() * 2;
      if (a.dx) a.facing = Math.sign(a.dx);
    }
    const nx = a.x + a.dx * speed * dt, ny = a.y + a.dy * speed * dt;
    if (!blocked(nx, ny) && coast(nx, ny) < -10) {
      a.x = nx;
      a.y = ny;
    } else a.turn = 0;
  }
  let leaving = false; // walking off the end of a bridge
  let dialog = null;
  let menu = null;
  let time = 0;

  // Some characters only show up at certain times in the story
  const shownPeople = () => people.filter((p) => !p.visible || p.visible(game));

  function nearbyThing() {
    const door = doors.find((d) => Math.hypot(d.x - blob.x, d.y - blob.y) < 16);
    if (door) return { label: `SPACE: ${door.label}`, door };
    const person = shownPeople().find((p) => Math.hypot(p.x - blob.x, p.y - blob.y) < 30);
    if (person) return { label: `SPACE: TALK TO ${person.name}`, person };
    const spot = spots.find((s) => Math.hypot((s.x - blob.x) / 24, (s.y - blob.y) / 11) < 1);
    if (spot) return { label: `SPACE: ${spot.name}`, spot };
    if (secret && !game.unicorn && Math.hypot(secret.x - blob.x, secret.y - blob.y) < 26) return { label: 'SPACE: PET THE UNICORN', unicorn: true };
    if (game.funMode && cake && Math.hypot((cake.x - blob.x) / 40, (cake.y + 6 - blob.y) / 20) < 1) return { label: 'SPACE: EAT CAKE!', cake: true };
    if (game.funMode && herd && !game.riding) {
      const u = herd.find((h) => Math.hypot(h.x - blob.x, h.y - blob.y) < 20);
      if (u) return { label: 'SPACE: RIDE UNICORN', herd: u };
    }
    if (eggSpot && !game.pet && isNight(game.clock) && Math.hypot(eggSpot.x - blob.x, eggSpot.y - blob.y) < 18) return { label: 'SPACE: PICK UP GLOWING EGG', egg: true };
    const bridge = bridges.find((b) => onThisBridge(b, blob.x, blob.y)); // the bridge you're standing on
    if (bridge) return { label: `BRIDGE TO ${ISLANDS[bridge.to].name}` };
    return null;
  }

  function interact(thing) {
    if (thing.egg) {
      takeEgg(game);
      Object.assign(pet, eggSpot);
      dialog = createDialog('YOU', ['A warm, glowing EGG! Something is wiggling inside...', 'Carry it around with you and see what happens!']);
      return;
    }
    if (thing.door) {
      const locked = thing.door.locked?.(game);
      if (locked) {
        dialog = createDialog('SIGN', [locked]);
        return;
      }
      playSound('door');
      game.enter(thing.door.goes);
      return;
    }
    if (thing.unicorn) {
      dialog = createDialog('SPARKLE', [
        'Neeeigh! You found my secret grove!',
        "I'm SPARKLE, the rainbow unicorn. Nobody has found me in a hundred years!",
        'Hop on my back! I run super fast.',
        'Press U any time to ride me, or to hop off.',
      ], () => {
        game.unicorn = true;
        game.riding = true;
        game.toast('YOU CAN RIDE SPARKLE! PRESS U');
        game.save();
      });
      return;
    }
    if (thing.cake) {
      // NOM NOM! Eating the cake makes you GIANT
      playSound('nom');
      setTimeout(() => playSound('grow'), 450);
      blob.giant = GIANT_TIME;
      game.toast('NOM NOM! YOU ARE GIANT!');
      return;
    }
    if (thing.herd) {
      herd.splice(herd.indexOf(thing.herd), 1);
      game.riding = true;
      game.toast('YEEHAW! PRESS U TO HOP OFF');
      return;
    }
    if (!thing.door && !thing.person && !thing.spot) return;
    const person = thing.person || people.find((p) => p.challenge === thing.spot.id);
    if (!person) {
      dialog = createDialog('SIGN', [`${thing.spot.name}: Coming soon!`]);
      return;
    }
    if (person.talk) {
      const { lines, onDone } = person.talk(game);
      dialog = createDialog(person.name, lines, onDone);
      return;
    }
    const onDone = person.challenge ? () => game.startChallenge(person.challenge) : null;
    dialog = createDialog(person.name, person.lines(game.medals), onDone);
  }

  return {
    island,

    // Arrive from the island next door: stand at the end of the bridge that comes from there
    arrive(from) {
      const b = bridges.find((x) => x.to === from) || bridges[0];
      if (b) {
        blob.x = b.land.x;
        blob.y = b.land.y + (b.dy ? 0 : 6);
        blob.facing = b.dx ? -b.dx : blob.facing;
      }
      Object.assign(pet, { x: blob.x - blob.facing * 16, y: blob.y + 2 });
      leaving = false;
      dialog = null;
      menu = null;
    },

    // For testing: stand next to the glowing egg
    goToEgg() {
      if (eggSpot) Object.assign(blob, { x: eggSpot.x - 20, y: eggSpot.y + 4 });
    },

    // For testing: stand next to the cake (and eat it if giant = true)
    goToCake(giant) {
      blob.x = cake.x;
      blob.y = cake.y + 14;
      if (giant) blob.giant = GIANT_TIME;
    },

    // For testing: stand next to the unicorn grove
    goToSecret() {
      if (secret) {
        blob.x = secret.x;
        blob.y = secret.y + 40;
      } else {
        blob.x = CX; // no unicorn here: go to the middle of the island
        blob.y = CY + 30;
      }
    },

    // Put the blob just outside a door (after leaving a building)
    standAtDoor(goes) {
      const d = doors.find((x) => x.goes === goes);
      if (d) {
        blob.x = d.x;
        blob.y = d.y + 14;
      }
      dialog = null;
      menu = null;
    },

    returnFromChallenge() {
      dialog = null;
      menu = null;
    },

    update(dt) {
      time += dt;
      game.clock += dt; // day and night
      if (menu && !menu.done) {
        updateMenu(menu, dt);
        return;
      }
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
      const fun = game.funMode;
      // In the air (jumping), you can go over trees, rocks and lava, but not the sea
      const inAir = blob.z > 0;
      const stuck = !fun && blob.z === 0 && blocked(blob.x, blob.y); // (like after FUN MODE is turned off over the sea)
      const canGo = (x, y) => {
        if (fun || stuck) return x > 3 && x < MAP_W - 3 && y > 8 && y < MAP_H - 2; // FUN MODE: fly anywhere!
        return inAir ? !(coast(x, y) >= 0 && !onBridge(x, y)) : !blocked(x, y);
      };
      if (blob.moving) {
        const len = Math.hypot(dx, dy);
        const speed = fun ? (game.riding ? FUN_UNICORN_SPEED : FUN_SPEED) : game.riding ? UNICORN_SPEED : WALK_SPEED;
        const nx = blob.x + (dx / len) * speed * dt;
        const ny = blob.y + (dy / len) * speed * dt;
        if (canGo(nx, blob.y)) blob.x = nx;
        if (canGo(blob.x, ny)) blob.y = ny;
        if (dx !== 0) blob.facing = dx;
        const before = Math.floor(blob.anim / Math.PI);
        blob.anim += dt * 12;
        if (Math.floor(blob.anim / Math.PI) !== before && blob.z === 0 && !game.funMode && !game.riding) playSound('step'); // pat pat
      }

      // Jumping (only on the unicorn)
      if (blob.z > 0 || blob.vz > 0) {
        blob.z += blob.vz * dt;
        blob.vz -= GRAVITY * dt;
        if (blob.z <= 0) {
          blob.z = 0;
          blob.vz = 0;
          // Landed on top of a tree or rock? Bounce again!
          if (!fun && blocked(blob.x, blob.y)) blob.vz = JUMP * 0.5;
        }
      }

      // U = hop on or off the unicorn (once you've found it, or any time in FUN MODE)
      if ((game.unicorn || fun) && input.justPressed('KeyU') && blob.z === 0) {
        game.riding = !game.riding;
        // In FUN MODE the unicorn stays here and wanders off when you hop off
        if (!game.riding && fun && herd) herd.push({ x: blob.x + 14, y: blob.y, dx: 0, dy: 0, turn: 1, facing: blob.facing, t: 0 });
        game.save();
      }

      // Shrink back after being GIANT
      if (blob.giant > 0) {
        blob.giant -= dt;
        if (blob.giant <= 0) playSound('shrink');
      }

      // FUN MODE animals
      if (fun) {
        if (!herd) makeAnimals();
        for (const u of herd) wander(u, 30, dt);
        // Animals make a funny sound when you come close (once, until you walk away again)
        sayCooldown -= dt;
        for (const a of [...herd.map((u) => Object.assign(u, { kind: 'unicorn' })), ...bunnies]) {
          const d = Math.hypot(a.x - blob.x, a.y - blob.y);
          if (d < 28 && !a.said && sayCooldown <= 0) {
            a.said = true;
            a.honk = 0.6; // show a little speech bubble
            sayCooldown = 0.3;
            playSound(ANIMAL_SOUNDS[a.kind]);
          } else if (d > 60) a.said = false;
          if (a.honk > 0) a.honk -= dt;
        }
        for (const b of bunnies) {
          const d = Math.hypot(b.x - blob.x, b.y - blob.y) || 1;
          if (b.kind === 'bunny') {
            // Bunnies run away if you come too close!
            if (d < 40 && b.turn > 0.3) {
              b.dx = (b.x - blob.x) / d;
              b.dy = (b.y - blob.y) / d;
              b.facing = Math.sign(b.dx) || 1;
              b.turn = 0.3;
            }
            wander(b, d < 40 ? 70 : 35, dt);
          } else if (b.kind === 'dog') {
            // Dogs follow you around like pets!
            b.t += dt;
            if (d < 160 && d > 26) {
              const sp = Math.min(game.riding ? 160 : 110, d * 2);
              const nx = b.x + ((blob.x - b.x) / d) * sp * dt, ny = b.y + ((blob.y - b.y) / d) * sp * dt;
              if (game.funMode || !blocked(nx, ny)) { b.x = nx; b.y = ny; }
              b.facing = blob.x > b.x ? 1 : -1;
              b.dx = 1; // (so it bounces while running)
            } else if (d <= 26) {
              b.dx = 0; b.dy = 0;
              b.facing = blob.x > b.x ? 1 : -1;
            } else wander(b, 30, dt);
          } else if (b.kind === 'kitten') {
            wander(b, 18, dt);
            b.love = d < 28; // a heart pops up when you visit
          } else if (b.kind === 'pigeon') {
            // Pigeons peck the ground... and fly away if you come close!
            if (d < 36 && b.z === 0) {
              b.flyX = (b.x - blob.x) / d;
              b.flyY = (b.y - blob.y) / d;
              b.facing = Math.sign(b.flyX) || 1;
              b.flying = 1.4;
            }
            if (b.flying > 0) {
              b.flying -= dt;
              b.t += dt;
              b.z = Math.min(40, b.z + 60 * dt);
              b.x = Math.max(20, Math.min(MAP_W - 20, b.x + b.flyX * 110 * dt));
              b.y = Math.max(20, Math.min(MAP_H - 20, b.y + b.flyY * 110 * dt));
            } else if (b.z > 0) {
              b.z = Math.max(0, b.z - 50 * dt); // landing
              b.t += dt;
            } else wander(b, 12, dt);
          }
        }
      }

      // Reached the edge of the map? Off to the next island!
      // (Normally only at the end of a bridge. In FUN MODE you can fly over the sea anywhere.)
      const edge = blob.x > MAP_W - 10 ? 'right' : blob.x < 10 ? 'left' : blob.y > MAP_H - 6 ? 'down' : blob.y < 16 ? 'up' : null;
      const next = edge && bridges.find((b) => b.dir === edge && bridgeOpen(b))?.to;
      if (next && !leaving && (fun || onBridge(blob.x, blob.y))) {
        leaving = true;
        game.crossTo(next);
        return;
      }

      // Picking up lost things
      for (const item of items) {
        if (!game.items[item.id] && Math.hypot(item.x - blob.x, item.y - blob.y) < 14) {
          game.items[item.id] = 'found';
          playSound('pickup');
          game.toast(`YOU FOUND: ${item.name}!`);
          game.save();
          dialog = createDialog('YOU', [`You found a ${item.name}!`, `Maybe ${item.owner} lost it? Bring it back!`]);
        }
      }

      // Your pet (or egg) follows you
      if (hasPet(game) || hasEgg(game)) updateFollower(pet, blob, dt);
      updateEgg(game, blob.moving, dt, () => hatchEgg(game,
        (name, lines, onDone) => { dialog = createDialog(name, lines, onDone); },
        (title, options, onPick) => { menu = createMenu(title, options, onPick); }));
      // Berries: walk over one and your pet eats it (it grows back later)
      if (hasPet(game)) {
        for (const b of berries) {
          if (time >= b.back && Math.hypot(b.x - blob.x, b.y - blob.y) < 12) {
            b.back = time + 90;
            game.toast(feedPet(game));
          }
        }
      }
      // The first night: a hint about the egg
      if (!game.pet && !game.eggHint && isNight(game.clock)) {
        game.eggHint = true;
        game.toast('A GLOW ON TROPICAL ISLAND...');
        game.save();
      }

      const thing = nearbyThing();
      if (input.justPressed('Space')) {
        if (thing && (thing.door || thing.person || thing.spot || thing.unicorn || thing.herd || thing.cake || thing.egg)) interact(thing);
        else if (game.riding && blob.z === 0) blob.vz = JUMP; // JUMP!
      }
    },

    draw(ctx) {
      const camX = Math.round(Math.max(0, Math.min(MAP_W - VIEW.width, blob.x - VIEW.width / 2)));
      const camY = Math.round(Math.max(0, Math.min(MAP_H - VIEW.height, blob.y - VIEW.height / 2)));
      ctx.save();
      ctx.translate(-camX, -camY);
      ctx.drawImage(map, 0, 0);

      // Twinkly water
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (const s of sparkles) if ((time + s.phase) % 2 < 0.25) ctx.fillRect(s.x, s.y, 2, 1);

      // Secret bridges (only after the secret hat code!)
      for (const b of bridges) if (b.secret && game.secretIsland) drawBridge(ctx, b);

      // Signs over the water: where does each bridge go?
      for (const b of bridges) {
        if (!bridgeOpen(b)) continue;
        const to = ISLANDS[b.to];
        const color = b.secret ? RAINBOW[Math.floor(time * 4) % 6] : to.hudColor || '#ffec27';
        if (b.dx) {
          // Left and right bridges: the sign floats above the bridge
          drawText(ctx, `TO ${to.name}`, Math.round(b.land.x + b.dx * 50), CY - BRIDGE - 14, { align: 'center', color });
        } else {
          // Up and down bridges: the sign hangs over the bridge, out over the water
          drawText(ctx, `TO ${to.name}`, CX, Math.round(b.land.y + b.dy * 50), { align: 'center', color });
        }
      }

      // The unicorn waiting in its secret grove
      if (secret && !game.unicorn) {
        drawShadow(ctx, secret.x, secret.y, 20);
        drawSprite(ctx, UNICORN, secret.x, secret.y + Math.round(Math.sin(time * 2)), { flip: Math.sin(time / 2) < 0 });
        if (Math.floor(time * 4) % 4 === 0) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(Math.round(secret.x + 12), Math.round(secret.y - 20), 2, 2);
        }
      }

      if (island.drawExtras) island.drawExtras(ctx, game, time);

      // Lost things lying on the ground (with a sparkle so you can spot them)
      for (const item of items) {
        if (game.items[item.id]) continue;
        const bob = Math.round(Math.sin(time * 3) * 1.5);
        ctx.drawImage(ITEMS[item.id], item.x - Math.floor(ITEMS[item.id].width / 2), item.y - ITEMS[item.id].height + bob);
        if (Math.floor(time * 3) % 3 === 0) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(item.x + 5, item.y - 10 + bob, 2, 2);
        }
      }

      const dark = darkness(game.clock);
      // Berries for your pet
      if (hasPet(game)) {
        for (const b of berries) if (time >= b.back) drawSprite(ctx, BERRY, b.x, b.y + Math.round(Math.sin(time * 2 + b.x) * 1));
      }
      // The glowing egg, waiting on the ground (only at night!)
      if (eggSpot && !game.pet && dark > 0.3) {
        drawShadow(ctx, eggSpot.x, eggSpot.y, 10);
        drawSprite(ctx, EGG, eggSpot.x, eggSpot.y);
        if (Math.floor(time * 3) % 2 === 0) {
          ctx.fillStyle = '#fff3bf';
          ctx.fillRect(eggSpot.x + 6, eggSpot.y - 14, 2, 2);
          ctx.fillRect(eggSpot.x - 7, eggSpot.y - 6, 1, 1);
        }
      }

      // Characters, sorted so the one lower on screen is drawn in front
      const drawList = [
        ...shownPeople().map((p) => ({
          y: p.y,
          draw: () => drawCharacter(ctx, p.sprite, p.x, p.y, { flip: true, bounce: (Math.sin(time * 4 + p.x) + 1) / 4, crown: p.challenge && !game.medals[p.challenge], hat: game.funMode ? 'party' : p.hat }),
        })),
        {
          y: blob.y,
          draw: () => {
            // GIANT? Draw everything twice as big (blinks when it's about to end)
            const giant = blob.giant > 0 && !(blob.giant < 3 && Math.floor(time * 8) % 2);
            if (giant) {
              ctx.save();
              ctx.translate(Math.round(blob.x), Math.round(blob.y));
              ctx.scale(2, 2);
              ctx.translate(-Math.round(blob.x), -Math.round(blob.y));
            }
            const b = blob.moving ? Math.abs(Math.sin(blob.anim)) : (Math.sin(time * 3) + 1) / 8;
            // How high up are you? (jumping, or flying in FUN MODE)
            const fly = game.funMode ? 8 + Math.round(Math.sin(time * 3) * 2) : 0;
            const up = Math.round(blob.z) + fly;
            // Rainbow trail (on the unicorn, or always in FUN MODE)
            if (blob.moving && (game.riding || game.funMode)) {
              RAINBOW.forEach((c, i) => {
                ctx.fillStyle = c;
                ctx.fillRect(Math.round(blob.x - blob.facing * 14 - blob.facing * ((time * 40) % 8)) - 3, Math.round(blob.y - 14 + i - up), 6, 1);
              });
            }
            if (game.riding) {
              const gallop = blob.moving && up === 0 ? Math.round(Math.abs(Math.sin(blob.anim * 0.8)) * 2) : 0;
              drawShadow(ctx, blob.x, blob.y, up ? 14 : 20);
              // You sit behind the head, so draw yourself first and the unicorn on top
              drawCharacter(ctx, PLAYER, blob.x - blob.facing * 5, blob.y - 6 - gallop - up, { flip: blob.facing < 0, shadow: false });
              drawSprite(ctx, UNICORN, blob.x, blob.y - gallop - up, { flip: blob.facing < 0 });
            } else {
              drawCharacter(ctx, PLAYER, blob.x, blob.y, { flip: blob.facing < 0, bounce: b, hop: (blob.moving ? b * 3 : 0) + up });
            }
            if (giant) ctx.restore();
          },
        },
      ];
      if (game.funMode && cake) drawList.push({ y: cake.y, draw: () => drawCake(ctx, cake.x, cake.y, time) });
      if (hasPet(game) || hasEgg(game)) drawList.push({ y: pet.y, draw: () => drawPet(ctx, game, pet, time) });
      // "WOOF!" "MEOW!" bubbles
      const WORDS = { bunny: 'BOING!', dog: 'WOOF!', kitten: 'MEOW!', pigeon: 'COO!', unicorn: 'NEIGH!' };
      const bubbles = [];
      if (game.funMode && herd) {
        for (const a of [...herd, ...bunnies]) if (a.honk > 0) bubbles.push(a);
        for (const u of herd) drawList.push({ y: u.y, draw: () => {
          drawShadow(ctx, u.x, u.y, 18);
          drawSprite(ctx, UNICORN, u.x, u.y - (u.dx || u.dy ? Math.round(Math.abs(Math.sin(u.t * 8))) : 0), { flip: u.facing < 0 });
        } });
        const SPRITES = { bunny: [BUNNY, BUNNY_BROWN], dog: [DOG, DOG_SPOTTY], kitten: [KITTEN, KITTEN_GREY], pigeon: [PIGEON, PIGEON] };
        for (const b of bunnies) drawList.push({ y: b.y, draw: () => {
          const moving = b.dx || b.dy;
          const hop = b.kind === 'bunny' && moving ? Math.round(Math.abs(Math.sin(b.t * 10)) * 4)
            : b.kind === 'dog' && moving ? Math.round(Math.abs(Math.sin(b.t * 14)) * 2)
            : b.kind === 'pigeon' && !b.z ? Math.round(Math.abs(Math.sin(b.t * 6))) : 0; // pigeons bob their heads
          const sprite = SPRITES[b.kind][b.alt ? 1 : 0];
          drawShadow(ctx, b.x, b.y, b.z ? 5 : 8);
          drawSprite(ctx, sprite, b.x, b.y - hop - Math.round(b.z), { flip: b.facing < 0 });
          if (b.kind === 'pigeon' && b.z > 0) {
            // Flapping wings
            const up = Math.floor(b.t * 12) % 2;
            ctx.fillStyle = '#ced4da';
            ctx.fillRect(Math.round(b.x) - 4, Math.round(b.y - b.z) - 6 - up * 3, 4, 1 + up);
            ctx.fillRect(Math.round(b.x), Math.round(b.y - b.z) - 6 - up * 3, 4, 1 + up);
          }
          if (b.kind === 'kitten' && b.love) {
            // A little pixel heart
            const hx = Math.round(b.x) - 3, hy = Math.round(b.y) - 18 - Math.round(Math.abs(Math.sin(time * 3)) * 2);
            ctx.fillStyle = '#ff6b9d';
            ctx.fillRect(hx, hy, 2, 2); ctx.fillRect(hx + 3, hy, 2, 2);
            ctx.fillRect(hx, hy + 1, 5, 2); ctx.fillRect(hx + 1, hy + 3, 3, 1); ctx.fillRect(hx + 2, hy + 4, 1, 1);
          }
          if (b.kind === 'dog' && !moving && Math.floor(time * 6) % 2) {
            // Wagging tail
            ctx.fillStyle = b.alt ? '#f1f3f5' : '#c68642';
            ctx.fillRect(Math.round(b.x) - b.facing * 6 - 1, Math.round(b.y) - 8, 2, 1);
          }
        } });
      }
      drawList.sort((a, b) => a.y - b.y).forEach((d) => d.draw());
      for (const a of bubbles) drawText(ctx, WORDS[a.kind], a.x, a.y - 30 - (0.6 - a.honk) * 15 - Math.round(a.z || 0), { align: 'center', color: '#ffec27' });

      if (island.animate) island.animate(ctx, time, VIEW);
      for (const s of spots) drawText(ctx, s.name, s.x, s.y - 34, { align: 'center', color: '#ffec27' });
      for (const d of doors) if (d.sign) drawText(ctx, d.sign, d.x, d.y - (d.signY || 74), { align: 'center', color: d.signColor || '#ffec27' });
      ctx.restore();
      if (island.animateScreen) island.animateScreen(ctx, time, VIEW);

      // NIGHT: darkness, with lights around you, doors, sports pads, fireflies and the egg
      if (dark > 0) {
        const lights = [{ x: blob.x - camX, y: blob.y - 8 - camY, r: 60 }];
        for (const d of doors) lights.push({ x: d.x - camX, y: d.y - 14 - camY, r: 36 });
        for (const sp of spots) lights.push({ x: sp.x - camX, y: sp.y - camY, r: 38 });
        for (const p of shownPeople()) lights.push({ x: p.x - camX, y: p.y - 8 - camY, r: 22 });
        if (eggSpot && !game.pet) lights.push({ x: eggSpot.x - camX, y: eggSpot.y - 6 - camY, r: 34 });
        const flies = fireflies.map((f) => fireflyAt(f, time)).filter((f) => f.on);
        for (const f of flies) lights.push({ x: f.x - camX, y: f.y - camY, r: 12 });
        drawNight(ctx, dark, lights);
        // The fireflies themselves
        ctx.fillStyle = `rgba(216, 245, 162, ${dark})`;
        for (const f of flies) ctx.fillRect(f.x - camX, f.y - camY, 2, 2);
      }

      // FUN MODE: confetti falling everywhere!
      if (game.funMode && confetti) {
        for (const c of confetti) {
          const x = Math.round((c.x + Math.sin(time * 2 + c.speed) * 6) % VIEW.width);
          const y = Math.round((c.y + time * c.speed) % (VIEW.height + 10)) - 5;
          ctx.fillStyle = c.color;
          ctx.fillRect(x, y, 2, Math.floor(time * 6 + c.speed) % 2 ? 2 : 1);
        }
      }

      // Screen text
      drawText(ctx, island.name, 6, 6, { color: island.hudColor });
      if (game.team) {
        const t = TEAMS[game.team];
        ctx.fillStyle = t.color;
        ctx.fillRect(6, 18, 7, 7);
        drawText(ctx, `TEAM ${t.name}`, 16, 18, { color: t.color });
      }
      if (game.funMode) {
        let fx = 6;
        'FUN MODE!'.split('').forEach((ch, i) => {
          drawText(ctx, ch, fx, 42, { color: RAINBOW[(i + Math.floor(time * 8)) % 6] });
          fx += textWidth(ctx, ch);
        });
      }
      const goal = storyGoal(game);
      if (goal) drawText(ctx, goal, 6, 30, { color: '#ff922b' });
      drawSkyIcon(ctx, VIEW.width - 52, 31, darkness(game.clock));
      ctx.drawImage(GEM, VIEW.width - 52, 18);
      drawText(ctx, `${Object.keys(game.gems).length}/${Object.keys(ISLANDS).length}`, VIEW.width - 42, 18, { color: '#99e9f2' });
      const count = Object.values(game.medals).filter(Boolean).length;
      ctx.drawImage(MEDAL, VIEW.width - 52, 5);
      drawText(ctx, `${count}/${Object.keys(game.medals).length}`, VIEW.width - 42, 6);
      // The MENU button (click it or press P)
      const mb = menuButton();
      ctx.fillStyle = '#fff';
      ctx.fillRect(mb.x, mb.y, mb.w, mb.h);
      ctx.fillStyle = '#1d2b53';
      ctx.fillRect(mb.x + 1, mb.y + 1, mb.w - 2, mb.h - 2);
      drawText(ctx, 'MENU', mb.x + mb.w / 2, mb.y + 3, { align: 'center', outline: false });

      if (menu && !menu.done) {
        drawMenu(ctx, menu);
      } else if (dialog && !dialog.done) {
        drawDialog(ctx, dialog);
      } else {
        const thing = nearbyThing();
        if (thing) drawText(ctx, thing.label, VIEW.width / 2, VIEW.height - 28, { align: 'center' });
      }
    },
  };
}

// A small bump in the ground (same color as the grass) with a tiny dark hole:
// the entrance to a secret cave. (x, y) = bottom of the hole
function drawCave(g, x, y, [, ground, light]) {
  x = Math.round(x);
  y = Math.round(y);
  pixelEllipse(g, x, y - 7, 15, 8, 'rgba(0,0,0,0.18)');
  pixelEllipse(g, x, y - 8, 14, 8, ground);
  pixelEllipse(g, x - 4, y - 12, 5, 2, light);
  g.fillStyle = '#0b0b10';
  g.fillRect(x - 4, y - 6, 8, 6);
  g.fillRect(x - 3, y - 7, 6, 1);
}

// A GIANT birthday cake (FUN MODE). (x, y) = bottom-middle
function drawCake(ctx, x, y, time) {
  x = Math.round(x);
  y = Math.round(y);
  pixelEllipse(ctx, x, y, 44, 8, 'rgba(0,0,0,0.25)');
  pixelEllipse(ctx, x, y - 2, 42, 7, '#dee2e6'); // plate
  const tiers = [
    { w: 36, h: 16, cake: '#f4c27a', icing: '#ff8fb8' },
    { w: 26, h: 14, cake: '#8b5a3c', icing: '#fff0f6' },
    { w: 16, h: 12, cake: '#f4c27a', icing: '#b197fc' },
  ];
  let top = y - 4;
  tiers.forEach((t, i) => {
    top -= t.h;
    ctx.fillStyle = '#3b2f3f';
    ctx.fillRect(x - t.w - 1, top - 1, t.w * 2 + 2, t.h + 2);
    ctx.fillStyle = t.cake;
    ctx.fillRect(x - t.w, top, t.w * 2, t.h);
    ctx.fillStyle = t.icing;
    ctx.fillRect(x - t.w, top, t.w * 2, 4);
    // Drippy icing and sprinkles
    for (let dx = -t.w; dx < t.w; dx += 5) ctx.fillRect(x + dx, top + 4, 3, 2 + ((dx + i * 3) % 3 === 0 ? 2 : 0));
    for (let dx = -t.w + 3; dx < t.w - 2; dx += 7) {
      ctx.fillStyle = RAINBOW[(dx + 40 + i) % 6];
      ctx.fillRect(x + dx, top + 8 + (dx % 2), 2, 1);
    }
  });
  // Candles with flickering flames
  for (const cx of [-10, -4, 2, 8]) {
    ctx.fillStyle = RAINBOW[(cx + 20) % 6];
    ctx.fillRect(x + cx, top - 8, 2, 8);
    ctx.fillStyle = Math.floor(time * 10 + cx) % 2 ? '#ffd43b' : '#ff922b';
    ctx.fillRect(x + cx, top - 11, 2, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + cx, top - 10, 1, 1);
  }
  drawText(ctx, 'CAKE!', x, top - 26, { align: 'center', color: RAINBOW[Math.floor(time * 6) % 6] });
}

// A wooden bridge over the water
function drawBridge(g, b) {
  const x1 = Math.round(b.x1), x2 = Math.round(b.x2), y1 = Math.round(b.y1), y2 = Math.round(b.y2);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x1, y1 + 4, x2 - x1, y2 - y1);
  g.fillStyle = '#a0703c';
  g.fillRect(x1, y1, x2 - x1, y2 - y1);
  g.fillStyle = '#7a5230';
  if (b.dx) {
    for (let x = x1; x < x2; x += 5) g.fillRect(x, y1, 1, y2 - y1); // planks
    g.fillStyle = '#5e3818';
    g.fillRect(x1, y1, x2 - x1, 2); // rails
    g.fillRect(x1, y2 - 2, x2 - x1, 2);
    for (let x = x1; x < x2; x += 24) { g.fillRect(x, y1 - 4, 2, 6); g.fillRect(x, y2 - 4, 2, 6); }
  } else {
    for (let y = y1; y < y2; y += 5) g.fillRect(x1, y, x2 - x1, 1);
    g.fillStyle = '#5e3818';
    g.fillRect(x1, y1, 2, y2 - y1);
    g.fillRect(x2 - 2, y1, 2, y2 - y1);
    for (let y = y1; y < y2; y += 24) { g.fillRect(x1 - 1, y - 4, 4, 6); g.fillRect(x2 - 3, y - 4, 4, 6); }
  }
}
