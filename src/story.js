// The big story: BOLTZ the cheating robot!
//
// game.story:
//   0 = not started (the intro plays)
//   1 = find Boltz in Blob City
//   2 = win medals to prove you're a champion
//   3 = you beat Boltz! The end.
import { BOLTZ, SENSEI, PLAYER, BIG_GOO, STONY, JELLY, FROSTY, EMBER, COCO, MAX, HATS, drawCharacter } from './sprites.js';
import { VIEW, drawText } from './pixel.js';
import { createDialog, updateDialog, drawDialog } from './dialog.js';
import { input } from './input.js';

export const MEDALS_NEEDED = 4;
const medalCount = (game) => Object.values(game.medals).filter(Boolean).length;

// The goal shown at the top of the screen
export function storyGoal(game) {
  if (!game.storyOn) return null;
  if (game.story === 1) return 'STORY: FIND THE ROBOT IN BLOB CITY';
  if (game.story === 2) {
    const n = medalCount(game);
    return n >= MEDALS_NEEDED ? 'STORY: BEAT BOLTZ IN BLOB CITY!' : `STORY: WIN ${MEDALS_NEEDED} MEDALS (${n}/${MEDALS_NEEDED})`;
  }
  return null;
}

// What Boltz says when you talk to him in Blob City
export function boltzTalk(game) {
  if (game.story === 1) {
    return {
      lines: [
        'BEEP BOOP! So YOU are the little blob everyone talks about.',
        'I am BOLTZ! I will win every sport on every island... by CHEATING! HA HA HA!',
        `You want to stop me? First prove you are a real champion. Win ${MEDALS_NEEDED} MEDALS!`,
        'Then come back for the ROBO SHOWDOWN! BEEP!',
      ],
      onDone: () => {
        game.story = 2;
        game.save();
      },
    };
  }
  const n = medalCount(game);
  if (n < MEDALS_NEEDED) {
    return { lines: [`BEEP. You only have ${n} medals. I need to see ${MEDALS_NEEDED}!`, 'Go beat the champions. Not that it matters. HA HA HA!'] };
  }
  return {
    lines: [`${n} MEDALS?! ... That does not compute!`, 'Fine! Time for the ROBO SHOWDOWN! Prepare to be DEFEATED!'],
    onDone: () => game.startBoss(),
  };
}

// A scene with a background picture and some dialog boxes on top
function createCutscene(drawBack, pages, onDone) {
  let time = 0;
  let page = 0;
  let dialog = null;
  const next = () => {
    if (page >= pages.length) return onDone();
    const p = pages[page++];
    dialog = createDialog(p.speaker, p.lines, next);
  };
  next();
  return {
    update(dt) {
      time += dt;
      updateDialog(dialog, dt);
    },
    draw(ctx) {
      drawBack(ctx, time, page);
      drawDialog(ctx, dialog);
    },
  };
}

function nightCity(ctx, time) {
  ctx.fillStyle = '#10102a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 40; i++) if ((i + Math.floor(time * 2)) % 7) ctx.fillRect((i * 97) % VIEW.width, (i * 31) % 120, 1, 1);
  for (let x = 0, i = 0; x < VIEW.width; x += 30, i++) {
    const h = 40 + ((i * 41) % 60);
    ctx.fillStyle = '#1d1d40';
    ctx.fillRect(x, 160 - h, 28, h);
    ctx.fillStyle = '#ffe066';
    for (let wy = 166 - h; wy < 150; wy += 10) if ((i + wy) % 3 === 0) ctx.fillRect(x + 8, wy, 3, 4);
  }
  ctx.fillStyle = '#343a40';
  ctx.fillRect(0, 160, VIEW.width, 80);
}

export function createIntro(onDone) {
  return createCutscene((ctx, time, page) => {
    nightCity(ctx, time);
    // Lightning flash, then Boltz is there!
    if (page === 1 && time % 3 < 0.15) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    if (page >= 2) {
      drawCharacter(ctx, BOLTZ, VIEW.width / 2, 158, { bounce: (Math.sin(time * 6) + 1) / 6 });
      drawText(ctx, 'BOLTZ', VIEW.width / 2, 116, { align: 'center', color: '#ff2e4d' });
    }
    if (page >= 3) {
      drawCharacter(ctx, SENSEI, 40, 158, { flip: false });
    }
    drawText(ctx, 'CHAPTER 1: THE ROBOT', VIEW.width / 2, 12, { align: 'center', color: '#ffec27' });
  }, [
    { speaker: 'STORY', lines: ['One dark night, in BLOB CITY...', 'Something fell from the sky with a big CRASH!'] },
    { speaker: '???', lines: ['BEEP... BOOP... SYSTEMS ONLINE.'] },
    { speaker: 'BOLTZ', lines: ['I AM BOLTZ! The greatest athlete in the universe!', 'I will win every sport on every island... by CHEATING! HA HA HA!'] },
    { speaker: 'SENSEI', lines: ['Oh no... a cheating robot!', 'Young blob, only a true champion can stop BOLTZ.', 'Cross the bridges to BLOB CITY and find him. Good luck!'] },
  ], onDone);
}

export function createEnding(onDone) {
  const crew = [BIG_GOO, STONY, JELLY, FROSTY, EMBER, COCO, MAX, SENSEI];
  const confetti = Array.from({ length: 70 }, (_, i) => ({ x: Math.random(), speed: 20 + Math.random() * 40, phase: Math.random() * 300, color: ['#ff2e4d', '#ffd43b', '#2ecc40', '#4dabf7', '#ff70c0'][i % 5] }));
  let theEnd = false;
  let endTime = 0;
  const scene = createCutscene((ctx, time) => {
    ctx.fillStyle = '#7ec8ff';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#8bd450';
    ctx.fillRect(0, 110, VIEW.width, 130);
    const gap = Math.min(34, (VIEW.width - 40) / crew.length);
    crew.forEach((s, i) => {
      const x = VIEW.width / 2 + (i - (crew.length - 1) / 2) * gap;
      drawCharacter(ctx, s, x, 128, { hop: Math.abs(Math.sin(time * 5 + i)) * 6 });
    });
    drawCharacter(ctx, PLAYER, VIEW.width / 2, 160, { hop: Math.abs(Math.sin(time * 6)) * 10, hat: 'crown' });
    for (const c of confetti) {
      ctx.fillStyle = c.color;
      ctx.fillRect(Math.round(c.x * VIEW.width + Math.sin(time * 3 + c.phase) * 4), Math.round((c.phase + time * c.speed) % VIEW.height), 2, 2);
    }
    drawText(ctx, 'YOU SAVED THE ISLANDS!', VIEW.width / 2, 20, { align: 'center', color: '#ffec27' });
  }, [
    { speaker: 'SENSEI', lines: ['You did it! BOLTZ is beaten!', 'No more cheating on our islands.'] },
    { speaker: 'BIG GOO', lines: ['That was AMAZING! You are the champion of champions!'] },
    { speaker: 'SENSEI', lines: [`Please take this: the ${HATS.crown.name}! Only a true hero can wear it.`, 'You can wear it any time. Ask HATTIE at the hat shop!'] },
  ], () => {
    theEnd = true;
  });

  // After the talking: THE END screen, then press SPACE
  return {
    update(dt) {
      if (!theEnd) return scene.update(dt);
      endTime += dt;
      if (endTime > 1 && input.justPressed('Space')) onDone();
    },
    draw(ctx) {
      if (!theEnd) return scene.draw(ctx);
      ctx.fillStyle = '#10102a';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      drawText(ctx, 'THE END', VIEW.width / 2, 80, { align: 'center', size: 16, color: '#ffec27' });
      drawText(ctx, 'THANKS FOR PLAYING!', VIEW.width / 2, 120, { align: 'center' });
      if (endTime > 1 && Math.floor(endTime * 2) % 2 === 0) drawText(ctx, 'PRESS SPACE', VIEW.width / 2, 180, { align: 'center', color: '#ccc' });
    },
  };
}
