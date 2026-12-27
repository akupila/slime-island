// The insides of buildings and caves.
import { playSound } from './music.js';
import { HATS, GEM, drawCharacter, setPlayerHat } from './sprites.js';
import { VIEW, drawSprite, drawText } from './pixel.js';
import { TEAMS, POINTS_FOR_QUEST } from './teams.js';
import { drawScoreboard, BOARD_W } from './scoreboard.js';
import { ISLANDS } from './islands.js';

// ---------- Team base (clubhouse) ----------
export function teamBase(teamId) {
  const team = TEAMS[teamId];
  return {
    title: `TEAM ${team.name} BASE`,
    titleColor: team.color,
    wall: team.light,
    trim: team.color,
    floor: '#c8a26a',
    floorLine: '#b08a52',
    drawBack(ctx, time, game) {
      // Team flags hanging on the wall
      for (let x = 12; x < VIEW.width; x += 40) {
        ctx.fillStyle = team.color;
        ctx.fillRect(x, 24, 14, 12);
        ctx.fillRect(x + 3, 36, 8, 3);
        ctx.fillRect(x + 6, 39, 2, 2);
      }
      drawScoreboard(ctx, game, VIEW.width / 2 - BOARD_W / 2, 44, time);
    },
    people: [
      { name: 'TEAMMATE', sprite: team.member, fx: 0.22, y: 170, talk: (game, api) => api.say('TEAMMATE', [`GO TEAM ${team.name}!`, `Every sport you win gives our team 100 points!`]) },
      { name: 'BUDDY', sprite: team.member, fx: 0.78, y: 190, talk: (game, api) => api.say('BUDDY', [`Captain ${team.captain} is outside. Ask for a quest!`, `Every quest gives our team ${POINTS_FOR_QUEST} points.`]) },
    ],
  };
}

// ---------- Hat shop in Blob City ----------
// Wear these hats in this order to open the bridge to the secret CRYSTAL ISLAND!
const SECRET_HAT_CODE = ['chef', 'viking', 'wizard', 'flower'];

export const hatShop = {
  title: 'HAT SHOP',
  titleColor: '#ff70c0',
  wall: '#ffe3ec',
  trim: '#ff70c0',
  floor: '#f1f3f5',
  floorLine: '#dee2e6',
  drawBack(ctx, time) {
    // Hats on little stands along the wall
    const ids = Object.keys(HATS).filter((id) => !HATS[id].unlock);
    const gap = VIEW.width / (ids.length + 1);
    ids.forEach((id, i) => {
      const x = Math.round(gap * (i + 1));
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(x - 1, 70, 2, 44);
      ctx.fillRect(x - 6, 112, 12, 2);
      ctx.fillStyle = '#ffd6e0';
      ctx.fillRect(x - 7, 62, 14, 8);
      drawSprite(ctx, HATS[id].sprite, x, 64 + Math.round(Math.sin(time * 2 + i)));
    });
  },
  // A magic mirror that whispers a riddle (the secret hat code!)
  things: [
    {
      fx: 0.88, y: 150,
      label: () => 'LOOK IN MIRROR',
      use: (game, api) => api.say('MIRROR', game.secretIsland
        ? ['The mirror shows a sparkly island far to the EAST...', 'You already opened the secret bridge!']
        : ['Mirror, mirror, shiny and old...', 'The mirror whispers: "Wear four hats, in the right order..."',
          '"First you COOK... then you FIGHT... then you cast a SPELL... then you smell something NICE."',
          '"...and the way to the hidden island shall open."']),
      draw: (ctx, x, y, game, time) => {
        x = Math.round(x);
        y = Math.round(y);
        ctx.fillStyle = '#8a5a2b';
        ctx.fillRect(x - 12, y - 44, 24, 40);
        ctx.fillRect(x - 2, y - 6, 4, 6);
        ctx.fillRect(x - 8, y - 1, 16, 2);
        ctx.fillStyle = game.secretIsland ? '#c5f6fa' : '#d0ebff';
        ctx.fillRect(x - 10, y - 42, 20, 36);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x - 6, y - 38, 2, 12);
        if (Math.floor(time * 3) % 4 === 0) ctx.fillRect(x + 4, y - 20, 2, 2); // twinkle
      },
    },
  ],
  people: [
    {
      name: 'HATTIE', sprite: TEAMS.berry.member, hat: 'tophat', fx: 0.5, y: 150,
      talk: (game, api) => {
        const options = Object.entries(HATS)
          .filter(([, h]) => !h.unlock || h.unlock(game))
          .map(([id, h]) => ({ label: h.name, value: id }));
        options.push({ label: 'NO HAT', value: 'none' });
        api.say('HATTIE', ['Welcome to the HAT SHOP! Every hat is free today!', 'Pick one to wear!'], () => {
          api.menu('PICK A HAT', options, (id) => {
            game.hat = id === 'none' ? null : id;
            setPlayerHat(game.hat);
            // The SECRET HAT CODE: remember the last hats you tried on
            game.hatCode = [...(game.hatCode || []), id].slice(-SECRET_HAT_CODE.length);
            // How many hats in a row match the start of the code? (so CHEF, CHEF, VIKING... still works)
            let progress = 0;
            for (let n = Math.min(game.hatCode.length, SECRET_HAT_CODE.length); n > 0; n--) {
              if (game.hatCode.slice(-n).every((h, i) => h === SECRET_HAT_CODE[i])) { progress = n; break; }
            }
            game.hatCode = game.hatCode.slice(-progress || game.hatCode.length); // forget wrong hats
            if (progress === 0) game.hatCode = [];
            const cracked = !game.secretIsland && progress === SECRET_HAT_CODE.length;
            if (cracked) game.secretIsland = true;
            game.save();
            const lines = [id === 'none' ? 'No hat? Classic look!' : `The ${HATS[id].name}! Looking GREAT!`];
            if (!game.secretIsland && progress > 0) lines.push(`*The mirror twinkles...* (${progress} of ${SECRET_HAT_CODE.length})`);
            api.say('HATTIE', lines, cracked ? () => {
              api.say('???', [
                '*The mirror starts to GLOW...*',
                '*RUMBLE RUMBLE* Something big just happened on the EAST side of BLOB CITY!',
                'A SECRET BRIDGE has appeared! Where could it lead...?',
              ], () => game.toast('A SECRET BRIDGE APPEARED IN BLOB CITY!'));
            } : null);
          });
        });
      },
    },
  ],
};

// ---------- Secret caves (one on every island) ----------
export function cave(islandId) {
  const island = ISLANDS[islandId];
  const glow = island.caveGlow || '#3bc9db';
  return {
    title: 'SECRET CAVE',
    titleColor: glow,
    wall: '#1a1a24',
    trim: '#2b2b38',
    floor: '#2b2b38',
    floorLine: '#24242f',
    dark: true,
    drawBack(ctx) {
      // Rocky wall
      ctx.fillStyle = '#24242f';
      for (let x = 0; x < VIEW.width; x += 22) ctx.fillRect(x, 20 + ((x * 7) % 30), 14, 10);
    },
    drawGlow(ctx, time) {
      // Glowing crystals
      for (let i = 0; i < 9; i++) {
        const x = Math.round((i + 0.5) * (VIEW.width / 9));
        const y = 60 + ((i * 37) % 50);
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.6 + Math.sin(time * 2 + i) * 0.3;
        ctx.fillRect(x, y - 8, 3, 8);
        ctx.fillRect(x + 3, y - 5, 2, 5);
        ctx.fillRect(x - 2, y - 4, 2, 4);
        ctx.globalAlpha = 1;
      }
    },
    things: [
      {
        fx: 0.5, y: 160,
        label: (game) => (game.gems[islandId] ? 'LOOK IN CHEST' : 'OPEN CHEST'),
        use: (game, api) => {
          if (game.gems[islandId]) {
            api.say('CHEST', ['The chest is empty. You already found the gem here!']);
            return;
          }
          game.gems[islandId] = true;
          playSound('pickup');
          game.note('cave');
          const count = Object.keys(game.gems).length;
          api.say('CHEST', ['You found a SECRET GEM!', `+${POINTS_FOR_QUEST} points for your team!`, `You have ${count} of ${Object.keys(ISLANDS).length} secret gems.${count === Object.keys(ISLANDS).length ? ' YOU FOUND THEM ALL!' : ''}`], () => game.addPoints(POINTS_FOR_QUEST));
        },
        draw(ctx, x, y, game, time) {
          const open = game.gems[islandId];
          ctx.fillStyle = '#3b2210';
          ctx.fillRect(x - 11, y - 14, 22, 15);
          ctx.fillStyle = '#a0703c';
          ctx.fillRect(x - 10, y - 9, 20, 9);
          ctx.fillStyle = '#ffd43b';
          ctx.fillRect(x - 10, y - 9, 20, 1);
          ctx.fillRect(x - 1, y - 7, 3, 3);
          if (open) {
            ctx.fillStyle = '#1f1208';
            ctx.fillRect(x - 10, y - 18, 20, 6);
          } else {
            ctx.fillStyle = '#8a5a2b';
            ctx.fillRect(x - 10, y - 13, 20, 4);
            // Sparkle: something good is inside!
            if (Math.floor(time * 3) % 3 === 0) {
              ctx.fillStyle = '#fff';
              ctx.fillRect(x + 8, y - 18, 2, 2);
            }
          }
          if (open) drawSprite(ctx, GEM, x, y - 18 - Math.round(Math.abs(Math.sin(time * 3)) * 3));
        },
      },
    ],
  };
}
