// A room inside a building (or a cave). The room's look and characters come from a "spec" (see rooms.js).
import { input } from '../input.js';
import { PLAYER, drawCharacter } from '../sprites.js';
import { VIEW, drawText } from '../pixel.js';
import { createDialog, updateDialog, drawDialog, createMenu, updateMenu, drawMenu } from '../dialog.js';

export const FLOOR_TOP = 120;
const FLOOR_BOTTOM = 228;

export function createRoom(game, spec, onLeave) {
  const you = { x: VIEW.width / 2, y: FLOOR_BOTTOM - 10, facing: 1, moving: false, anim: 0 };
  let dialog = null;
  let menu = null;
  let time = 0;

  // People and things have an x from 0 (left wall) to 1 (right wall), so the room works at any width
  const at = (o) => ({ x: Math.round(o.fx * VIEW.width), y: o.y });
  const people = spec.people || [];
  const things = spec.things || [];

  // These let a person or thing in the room talk or show a menu
  const api = {
    say: (name, lines, onDone) => { dialog = createDialog(name, lines, onDone); },
    menu: (title, options, onPick) => { menu = createMenu(title, options, onPick); },
  };

  function nearby() {
    for (const p of people) {
      const pos = at(p);
      if (Math.hypot(pos.x - you.x, pos.y - you.y) < 28) return { label: `SPACE: TALK TO ${p.name}`, use: () => p.talk(game, api) };
    }
    for (const t of things) {
      const pos = at(t);
      if (Math.hypot(pos.x - you.x, pos.y - you.y) < 24) return { label: `SPACE: ${t.label(game)}`, use: () => t.use(game, api) };
    }
    if (Math.abs(you.x - VIEW.width / 2) < 16 && you.y > FLOOR_BOTTOM - 12) return { label: 'SPACE: LEAVE', use: onLeave };
    return null;
  }

  const solid = (x, y) => [...people, ...things].some((o) => {
    const pos = at(o);
    return Math.hypot((x - pos.x) / 12, (y - pos.y) / 6) < 1;
  });

  return {
    update(dt) {
      time += dt;
      if (menu && !menu.done) return updateMenu(menu, dt);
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
        const nx = Math.max(14, Math.min(VIEW.width - 14, you.x + (dx / len) * 80 * dt));
        const ny = Math.max(FLOOR_TOP + 14, Math.min(FLOOR_BOTTOM, you.y + (dy / len) * 80 * dt));
        if (!solid(nx, you.y)) you.x = nx;
        if (!solid(you.x, ny)) you.y = ny;
        if (dx) you.facing = dx;
        you.anim += dt * 12;
      }
      const near = nearby();
      if (near && input.justPressed('Space')) near.use();
    },

    draw(ctx) {
      // Wall
      ctx.fillStyle = spec.wall;
      ctx.fillRect(0, 0, VIEW.width, FLOOR_TOP);
      ctx.fillStyle = spec.trim;
      ctx.fillRect(0, FLOOR_TOP - 6, VIEW.width, 6);
      // Floor
      ctx.fillStyle = spec.floor;
      ctx.fillRect(0, FLOOR_TOP, VIEW.width, VIEW.height - FLOOR_TOP);
      ctx.fillStyle = spec.floorLine;
      for (let y = FLOOR_TOP + 16; y < VIEW.height; y += 16) ctx.fillRect(0, y, VIEW.width, 1);
      // Door mat at the exit
      ctx.fillStyle = spec.trim;
      ctx.fillRect(VIEW.width / 2 - 14, VIEW.height - 8, 28, 8);

      if (spec.drawBack) spec.drawBack(ctx, time, game);

      // Things and people, sorted so lower = in front
      const list = [
        ...things.map((t) => ({ y: t.y, draw: () => { const p = at(t); t.draw(ctx, p.x, p.y, game, time); } })),
        ...people.map((p) => ({ y: p.y, draw: () => { const pos = at(p); drawCharacter(ctx, p.sprite, pos.x, pos.y, { flip: pos.x > you.x, bounce: (Math.sin(time * 3 + pos.x) + 1) / 6, hat: p.hat }); } })),
        {
          y: you.y,
          draw: () => {
            const b = you.moving ? Math.abs(Math.sin(you.anim)) : (Math.sin(time * 3) + 1) / 8;
            drawCharacter(ctx, PLAYER, you.x, you.y, { flip: you.facing < 0, bounce: b, hop: you.moving ? b * 3 : 0 });
          },
        },
      ];
      list.sort((a, b) => a.y - b.y).forEach((o) => o.draw());

      // Caves are dark: only a circle of light around you
      if (spec.dark) {
        const light = ctx.createRadialGradient(you.x, you.y - 8, 40, you.x, you.y - 8, 140);
        light.addColorStop(0, 'rgba(0,0,0,0)');
        light.addColorStop(1, 'rgba(0,0,0,0.7)');
        ctx.fillStyle = light;
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      }
      // Things that glow in the dark (drawn on top of the darkness)
      if (spec.drawGlow) spec.drawGlow(ctx, time, game);

      drawText(ctx, spec.title, 6, 6, { color: spec.titleColor || '#fff' });

      if (menu && !menu.done) drawMenu(ctx, menu);
      else if (dialog && !dialog.done) drawDialog(ctx, dialog);
      else {
        const near = nearby();
        if (near) drawText(ctx, near.label, VIEW.width / 2, VIEW.height - 28, { align: 'center' });
      }
    },
  };
}
