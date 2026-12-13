// Pick your team! Shown the first time you play.
import { input } from '../input.js';
import { drawCharacter } from '../sprites.js';
import { VIEW, drawText } from '../pixel.js';
import { TEAMS } from '../teams.js';
import { DIFFICULTIES } from '../difficulty.js';

export function createTeamSelect(onPick) {
  const teams = Object.values(TEAMS);
  let index = 0;
  const levels = Object.keys(DIFFICULTIES);
  let level = 1; // normal
  let time = 0;

  return {
    update(dt) {
      time += dt;
      if (input.justPressed('ArrowLeft') || input.justPressed('KeyA')) index = (index + teams.length - 1) % teams.length;
      if (input.justPressed('ArrowRight') || input.justPressed('KeyD')) index = (index + 1) % teams.length;
      if (input.justPressed('ArrowUp') || input.justPressed('KeyW')) level = Math.max(0, level - 1);
      if (input.justPressed('ArrowDown') || input.justPressed('KeyS')) level = Math.min(levels.length - 1, level + 1);
      if (input.justPressed('Space') || input.justPressed('Enter')) onPick(teams[index].id, levels[level]);
    },
    draw(ctx) {
      const team = teams[index];
      ctx.fillStyle = '#1a1033';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      // Stripes in the team color
      ctx.fillStyle = team.color;
      ctx.globalAlpha = 0.25;
      for (let x = -240 + ((time * 20) % 40); x < VIEW.width; x += 40) {
        for (let y = 0; y < VIEW.height; y++) ctx.fillRect(x + y, y, 14, 1);
      }
      ctx.globalAlpha = 1;

      drawText(ctx, 'PICK YOUR TEAM!', VIEW.width / 2, 20, { align: 'center', size: 16, color: '#ffec27' });

      const gap = Math.min(70, VIEW.width / 4.5);
      teams.forEach((t, i) => {
        const x = VIEW.width / 2 + (i - 1.5) * gap;
        const picked = i === index;
        if (picked) {
          ctx.fillStyle = '#fff';
          ctx.fillRect(Math.round(x - 26), 86, 52, 70);
          ctx.fillStyle = t.color;
          ctx.fillRect(Math.round(x - 24), 88, 48, 66);
        }
        drawCharacter(ctx, t.sprite, x, 130, { bounce: picked ? Math.abs(Math.sin(time * 6)) : 0, hop: picked ? Math.abs(Math.sin(time * 6)) * 6 : 0 });
        drawText(ctx, t.name, x, 140, { align: 'center', color: picked ? '#fff' : '#8b9bb4' });
      });

      drawText(ctx, `TEAM ${team.name}  -  CAPTAIN ${team.captain}`, VIEW.width / 2, 164, { align: 'center', color: team.color });

      // Difficulty
      drawText(ctx, 'DIFFICULTY', VIEW.width / 2, 182, { align: 'center', color: '#ccc' });
      levels.forEach((id, i) => {
        const d = DIFFICULTIES[id];
        const x = VIEW.width / 2 + (i - 1) * 64;
        const on = i === level;
        if (on) {
          ctx.fillStyle = d.color;
          ctx.fillRect(Math.round(x - 30), 193, 60, 13);
        }
        drawText(ctx, d.name, x, 196, { align: 'center', color: on ? '#000' : '#8b9bb4', outline: !on });
      });

      drawText(ctx, 'LEFT/RIGHT: TEAM   UP/DOWN: DIFFICULTY', VIEW.width / 2, 216, { align: 'center', color: '#ccc' });
      drawText(ctx, 'SPACE: START!', VIEW.width / 2, 228, { align: 'center', color: '#ffec27' });
    },
  };
}
