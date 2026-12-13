// Inside the Dojo: talk to SENSEI to turn your medals into trophies for the shelf.
import { input } from '../input.js';
import { PLAYER, SENSEI, TROPHY, TROPHY_EMPTY, drawCharacter } from '../sprites.js';
import { VIEW, drawText, drawSprite } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

// Every sport, in the order they sit on the shelf
export const SPORTS = [
  { id: 'race', short: 'RACE', name: 'RUNNING RACE' },
  { id: 'rocks', short: 'ROCKS', name: 'ROCK JUMPING' },
  { id: 'dance', short: 'DANCE', name: 'DANCING' },
  { id: 'snow', short: 'SNOW', name: 'SNOWBALL FIGHT' },
  { id: 'lava', short: 'LAVA', name: 'LAVA DODGE' },
  { id: 'surf', short: 'SURF', name: 'SURFING' },
  { id: 'hoops', short: 'HOOPS', name: 'BASKETBALL' },
  { id: 'ski', short: 'SKI', name: 'SKIING' },
];

const FLOOR_TOP = 120;
const FLOOR_BOTTOM = 228;

export function createDojo(game, onLeave) {
  const you = { x: VIEW.width / 2, y: FLOOR_BOTTOM - 10, facing: 1, moving: false, anim: 0 };
  const sensei = () => ({ x: VIEW.width / 2, y: FLOOR_TOP + 40 });
  const door = () => ({ x: VIEW.width / 2, y: FLOOR_BOTTOM });
  let dialog = null;
  let time = 0;
  let shine = {}; // trophies that just got awarded sparkle for a while

  const allDone = () => SPORTS.every((s) => game.trophies[s.id]);

  function talk() {
    const fresh = SPORTS.filter((s) => game.medals[s.id] && !game.trophies[s.id]);
    const count = SPORTS.filter((s) => game.trophies[s.id]).length;
    let lines;
    if (fresh.length > 0) {
      lines = ['Ah! I can see you have beaten a champion.'];
      for (const s of fresh) lines.push(`For winning ${s.name}, I award you the ${s.short} TROPHY!`);
      const total = count + fresh.length;
      lines.push(total === SPORTS.length
        ? `ALL ${SPORTS.length} TROPHIES! You are the GRAND CHAMPION of all the islands! I am so proud of you!`
        : `You have ${total} of ${SPORTS.length} trophies. Keep training, young blob!`);
      dialog = createDialog('SENSEI', lines, () => {
        for (const s of fresh) {
          game.trophies[s.id] = true;
          shine[s.id] = time;
        }
        game.save();
      });
      return;
    }
    if (allDone()) lines = ['Welcome back, GRAND CHAMPION!', 'The whole island tells stories about you.'];
    else if (count === 0) lines = ['Welcome to the DOJO, young blob.', 'Beat the champion of a sport, then come back to me.', 'I will give you a TROPHY for the shelf behind me!', 'Champions live on every island. Cross the bridges to find them!'];
    else lines = [`You have ${count} of ${SPORTS.length} trophies.`, 'Beat more champions, then come back to me!'];
    dialog = createDialog('SENSEI', lines);
  }

  return {
    update(dt) {
      time += dt;
      if (dialog && !dialog.done) {
        updateDialog(dialog, dt);
        you.moving = false;
        return;
      }
      let dx = 0, dy = 0;
      if (input.left()) dx -= 1;
      if (input.right()) dx += 1;
      if (input.up()) dy -= 1;
      if (input.down()) dy += 1;
      you.moving = dx !== 0 || dy !== 0;
      if (you.moving) {
        const len = Math.hypot(dx, dy);
        const nx = Math.max(16, Math.min(VIEW.width - 16, you.x + (dx / len) * 80 * dt));
        const ny = Math.max(FLOOR_TOP + 14, Math.min(FLOOR_BOTTOM, you.y + (dy / len) * 80 * dt));
        const s = sensei();
        if (Math.hypot((nx - s.x) / 16, (ny - s.y) / 8) > 1) {
          you.x = nx;
          you.y = ny;
        }
        if (dx) you.facing = dx;
        you.anim += dt * 12;
      }
      const s = sensei(), d = door();
      if (input.justPressed('Space')) {
        if (Math.hypot(s.x - you.x, s.y - you.y) < 32) talk();
        else if (Math.hypot(d.x - you.x, d.y - you.y) < 20) onLeave();
      }
    },

    draw(ctx) {
      // Back wall: paper panels and wooden beams
      ctx.fillStyle = '#f1e3c4';
      ctx.fillRect(0, 0, VIEW.width, FLOOR_TOP);
      ctx.fillStyle = '#8a5a2b';
      for (let x = 0; x < VIEW.width; x += 40) ctx.fillRect(x, 0, 3, FLOOR_TOP);
      ctx.fillRect(0, 22, VIEW.width, 3);
      ctx.fillStyle = '#5e3818';
      ctx.fillRect(0, FLOOR_TOP - 6, VIEW.width, 6);

      // Trophy shelf
      const shelfY = 72;
      const gap = Math.min(44, (VIEW.width - 20) / SPORTS.length);
      const startX = VIEW.width / 2 - (gap * (SPORTS.length - 1)) / 2;
      ctx.fillStyle = '#5e3818';
      ctx.fillRect(Math.round(startX - gap / 2), shelfY, Math.round(gap * SPORTS.length), 4);
      SPORTS.forEach((s, i) => {
        const x = Math.round(startX + i * gap);
        const got = game.trophies[s.id];
        drawSprite(ctx, got ? TROPHY : TROPHY_EMPTY, x, shelfY);
        if (got && shine[s.id] !== undefined && time - shine[s.id] < 4 && Math.floor(time * 8) % 2 === 0) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(x - 8, shelfY - 14, 2, 2);
          ctx.fillRect(x + 7, shelfY - 8, 2, 2);
          ctx.fillRect(x - 1, shelfY - 18, 2, 2);
        }
        drawText(ctx, s.short, x, shelfY + (i % 2 ? 18 : 8), { align: 'center', color: got ? '#b8860b' : '#9a8a70', outline: false });
      });

      // The giant Grand Champion trophy
      if (allDone()) {
        drawSprite(ctx, TROPHY, VIEW.width / 2, shelfY - 18, { scaleX: 3, scaleY: 3 });
        drawText(ctx, 'GRAND CHAMPION', VIEW.width / 2, 4, { align: 'center', color: '#ffd43b' });
      } else {
        drawText(ctx, 'DOJO', VIEW.width / 2, 6, { align: 'center', color: '#5e3818', outline: false });
      }

      // Tatami floor
      ctx.fillStyle = '#d8c38a';
      ctx.fillRect(0, FLOOR_TOP, VIEW.width, VIEW.height - FLOOR_TOP);
      ctx.fillStyle = '#b8a26a';
      for (let y = FLOOR_TOP + 20; y < VIEW.height; y += 30) ctx.fillRect(0, y, VIEW.width, 1);
      for (let x = 30; x < VIEW.width; x += 60) ctx.fillRect(x, FLOOR_TOP, 1, VIEW.height - FLOOR_TOP);
      // Red mat for Sensei
      const s = sensei();
      ctx.fillStyle = '#c92a2a';
      ctx.fillRect(s.x - 24, s.y - 8, 48, 14);
      // Door at the bottom
      const d = door();
      ctx.fillStyle = '#3b2210';
      ctx.fillRect(d.x - 12, VIEW.height - 8, 24, 8);

      const list = [
        { y: s.y, draw: () => drawCharacter(ctx, SENSEI, s.x, s.y, { bounce: (Math.sin(time * 2) + 1) / 8 }) },
        {
          y: you.y,
          draw: () => {
            const b = you.moving ? Math.abs(Math.sin(you.anim)) : (Math.sin(time * 3) + 1) / 8;
            drawCharacter(ctx, PLAYER, you.x, you.y, { flip: you.facing < 0, bounce: b, hop: you.moving ? b * 3 : 0 });
          },
        },
      ];
      list.sort((a, b) => a.y - b.y).forEach((c) => c.draw());

      if (dialog && !dialog.done) {
        drawDialog(ctx, dialog);
      } else if (Math.hypot(s.x - you.x, s.y - you.y) < 32) {
        drawText(ctx, 'SPACE: TALK TO SENSEI', VIEW.width / 2, VIEW.height - 28, { align: 'center' });
      } else if (Math.hypot(d.x - you.x, d.y - you.y) < 20) {
        drawText(ctx, 'SPACE: LEAVE', VIEW.width / 2, VIEW.height - 28, { align: 'center' });
      }
    },
  };
}
