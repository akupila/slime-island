// Your PET SLIME! It starts as a glowing egg (found at night on Tropical Island),
// hatches after you carry it around, follows you everywhere, and grows when you feed it berries.
import { PET_COLORS, PET_SPRITES, EGG } from './sprites.js';
import { drawSprite, drawShadow } from './pixel.js';
import { playSound } from './music.js';

export const EGG_ISLAND = 'tropical';
export const HATCH_SECONDS = 30; // how long you walk around with the egg before it hatches
export const PET_NAMES = ['BLOOP', 'JELLY', 'GOOEY', 'WOBBLE', 'PUDDING'];

// How big is your pet? It grows when it has eaten enough berries
const STAGES = [
  { fed: 0, size: 0.55, name: 'BABY' },
  { fed: 5, size: 0.7, name: 'LITTLE' },
  { fed: 15, size: 0.85, name: 'BIG' },
  { fed: 30, size: 1.05, name: 'SUPER' },
];
const stageOf = (fed) => STAGES.filter((s) => fed >= s.fed).length - 1;
export const hasPet = (game) => !!game.pet?.color;
export const hasEgg = (game) => !!game.pet?.egg;

// The pet hops along behind you
export function createFollower(x, y) {
  return { x, y, facing: 1, hop: 0, moving: false, spin: 0 };
}
export function updateFollower(f, blob, dt) {
  const tx = blob.x - blob.facing * 16, ty = blob.y + 2;
  const d = Math.hypot(tx - f.x, ty - f.y);
  if (d > 120) Object.assign(f, { x: tx, y: ty }); // too far behind? (like after a bridge) jump right back
  f.moving = d > 4;
  if (f.moving) {
    const speed = Math.max(70, d * 4);
    const step = Math.min(d, speed * dt);
    f.x += ((tx - f.x) / d) * step;
    f.y += ((ty - f.y) / d) * step;
    if (Math.abs(tx - f.x) > 2) f.facing = tx > f.x ? 1 : -1;
    f.hop += dt * 14;
    f.spin += (step / 6) * f.facing; // ROLL like a ball (turns more the further it goes)
  } else {
    // Stopped: wobble back to standing up straight
    const upright = Math.round(f.spin / (Math.PI * 2)) * Math.PI * 2;
    f.spin += (upright - f.spin) * Math.min(1, dt * 8);
  }
}

export function drawPet(ctx, game, f, time) {
  if (hasEgg(game)) {
    // The egg wobbles more and more when it's about to hatch
    const shake = (game.pet.carried / HATCH_SECONDS) * 2.5;
    const wob = Math.round(Math.sin(time * 18) * shake);
    const bounce = f.moving ? Math.round(Math.abs(Math.sin(f.hop)) * 3) : 0;
    drawShadow(ctx, f.x, f.y, 10);
    drawSprite(ctx, EGG, f.x + wob, f.y - bounce);
    return;
  }
  if (!hasPet(game)) return;
  const s = STAGES[stageOf(game.pet.fed)].size;
  const sprite = PET_SPRITES[game.pet.color];
  const w = Math.round(sprite.width * s), h = Math.round(sprite.height * s);
  drawShadow(ctx, f.x, f.y, Math.round(16 * s));
  // Spin around the middle of the slime while it rolls
  const squish = f.moving ? 1 : 1 - ((Math.sin(time * 4) + 1) / 8) * 0.12;
  ctx.save();
  ctx.translate(Math.round(f.x), Math.round(f.y - h / 2));
  ctx.rotate(f.spin);
  if (f.facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(sprite, -w / 2, h / 2 - h * squish, w, h * squish);
  ctx.restore();
}

// Picking up the egg
export function takeEgg(game) {
  game.pet = { egg: true, carried: 0 };
  game.save();
  playSound('boing');
}

// Carrying the egg: it hatches after a while! Calls hatch() once when it's time.
export function updateEgg(game, moving, dt, hatch) {
  if (!hasEgg(game) || !moving) return;
  game.pet.carried += dt;
  if (game.pet.carried >= HATCH_SECONDS) hatch();
}

// The hatching: pick a color and a name. say(name, lines, onDone) and menu(title, options, onPick) come from the island.
export function hatchEgg(game, say, menu) {
  game.pet.carried = 0; // (so it doesn't hatch twice)
  playSound('grow');
  say('EGG', ['*crack...*', '*CRACK CRACK!*', 'The egg HATCHED! A baby slime is looking at you with big shiny eyes!'], () => {
    menu('WHAT COLOR?', Object.entries(PET_COLORS).map(([id, c]) => ({ label: c.name, value: id })), (color) => {
      menu('PICK A NAME', PET_NAMES.map((n) => ({ label: n, value: n })), (name) => {
        game.pet = { color, name, fed: 0 };
        game.save();
        playSound('meow');
        say(name, [`Bloop bloop! (${name} loves you!)`, `${name} will follow you everywhere. Feed it BERRIES and it will grow BIG!`]);
      });
    });
  });
}

// Eating a berry. Returns a message to show.
export function feedPet(game) {
  const before = stageOf(game.pet.fed);
  game.pet.fed++;
  game.save();
  const after = stageOf(game.pet.fed);
  if (after > before) {
    playSound('grow');
    return `WOW! ${game.pet.name} GREW BIGGER!`;
  }
  playSound('nom');
  const next = STAGES[after + 1];
  return next ? `YUM! ${game.pet.name}: ${game.pet.fed}/${next.fed} BERRIES` : `YUM! ${game.pet.name} LOVES BERRIES!`;
}
