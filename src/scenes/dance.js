// Dancing: arrows float up the screen. Press the matching arrow key when it reaches the top line!
import { input } from '../input.js';
import { byDifficulty } from '../difficulty.js';
import { PLAYER, JELLY, drawCharacter } from '../sprites.js';
import { VIEW, drawText, makeSprite } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

export const DANCE_TEMPO = 130;
const BEAT = 60 / DANCE_TEMPO;
let JELLY_SCORE = 3500; // set by the difficulty
const SONG = 40; // seconds of dancing
const LINE_Y = 40; // the line at the top where you hit the arrows
const SPEED = 110; // how fast arrows float up

// One arrow picture (pointing up). We turn it for the other directions.
const ARROW = ['.....k.....', '....kak....', '...kaaak...', '..kaaaaak..', '.kaaaaaaak.', 'kkkkaaakkkk', '...kaaak...', '...kaaak...', '...kaaak...', '...kaaak...', '...kkkkk...'];
const LANES = [
  { name: 'left', keys: ['ArrowLeft', 'KeyA'], turn: -Math.PI / 2, color: '#c77dff' },
  { name: 'down', keys: ['ArrowDown', 'KeyS'], turn: Math.PI, color: '#4dabf7' },
  { name: 'up', keys: ['ArrowUp', 'KeyW'], turn: 0, color: '#2ecc40' },
  { name: 'right', keys: ['ArrowRight', 'KeyD'], turn: Math.PI / 2, color: '#ff6b6b' },
];
for (const lane of LANES) {
  lane.sprite = makeSprite(ARROW, { a: lane.color, k: '#1d1d1d' });
  lane.target = makeSprite(ARROW, { a: '#3a3a5a', k: '#8b9bb4' });
}

function makeSteps() {
  const steps = [];
  let lastLane = 0;
  for (let t = 4; t < SONG + 3; t += BEAT / 2) {
    const onBeat = Math.round((t - 4) / BEAT * 2) % 2 === 0;
    const chance = onBeat ? 0.65 : t > 14 ? 0.18 : 0;
    if (Math.random() > chance) continue;
    let lane = Math.floor(Math.random() * 4);
    if (lane === lastLane && Math.random() < 0.5) lane = (lane + 1 + Math.floor(Math.random() * 3)) % 4;
    lastLane = lane;
    steps.push({ t, lane, done: false });
  }
  return steps;
}

export function createDance(game, onFinish) {
  // How hard is it? (Easy / Normal / Hard)
  JELLY_SCORE = byDifficulty(game, { easy: 2500, normal: 3500, hard: 4800 });
  const steps = makeSteps();
  const songEnd = steps[steps.length - 1].t + 1.5;
  const pops = [];
  let songTime = 0;
  let score = 0, combo = 0, best = 0;
  let pose = -1, poseTime = 0;
  let flash = [0, 0, 0, 0];
  let phase = 'play';
  let clock = 0;
  let dialog = null;
  let won = false;

  const laneX = (i) => Math.round(VIEW.width / 2 - 36 + i * 24);

  return {
    update(dt) {
      songTime += dt;
      poseTime += dt;
      for (const p of pops) p.t += dt;
      flash = flash.map((f) => Math.max(0, f - dt * 4));

      if (phase === 'play') {
        LANES.forEach((lane, i) => {
          if (!lane.keys.some((k) => input.justPressed(k))) return;
          flash[i] = 1;
          // Find the closest arrow in this lane
          let bestStep = null;
          for (const s of steps) {
            if (s.done || s.lane !== i) continue;
            const off = Math.abs(s.t - songTime);
            if (off < 0.2 && (!bestStep || off < Math.abs(bestStep.t - songTime))) bestStep = s;
          }
          if (!bestStep) return;
          bestStep.done = true;
          const off = Math.abs(bestStep.t - songTime);
          const perfect = off < 0.08;
          combo++;
          best = Math.max(best, combo);
          score += (perfect ? 100 : 50) + combo * 2;
          pops.push({ text: perfect ? 'PERFECT!' : 'GOOD', color: perfect ? '#ffec27' : '#4dabf7', t: 0 });
          pose = i;
          poseTime = 0;
        });

        // Arrows that floated past without being hit
        for (const s of steps) {
          if (!s.done && songTime - s.t > 0.2) {
            s.done = true;
            s.missed = true;
            combo = 0;
            pops.push({ text: 'MISS', color: '#ff6b6b', t: 0 });
          }
        }

        if (songTime > songEnd) {
          phase = 'done';
          won = score > JELLY_SCORE;
        }
        return;
      }

      clock += dt;
      if (!dialog && clock > 1.2) {
        const lines = won
          ? [`${score} points! Those moves are AMAZING!`, "You're the new DANCING CHAMPION!", 'Take the DANCE MEDAL!']
          : [`${score} points. My best is ${JELLY_SCORE}!`, 'Tip: press the key right when the arrow touches the gray arrows at the top!', "Let's dance again!"];
        dialog = createDialog('JELLY', lines, () => onFinish(won));
      }
      if (dialog) updateDialog(dialog, dt);
    },

    draw(ctx) {
      const beat = Math.floor(songTime / BEAT);
      const beatPhase = (songTime / BEAT) % 1;

      // Disco floor that changes color on every beat
      const disco = ['#ff70c0', '#c77dff', '#4dabf7', '#2ecc40', '#ffd43b', '#ff6b6b'];
      ctx.fillStyle = '#1a1033';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      for (let y = 160; y < VIEW.height; y += 16) {
        for (let x = 0; x < VIEW.width; x += 16) {
          const i = (x / 16 + y / 16 + beat) % disco.length;
          ctx.fillStyle = (x / 16 + y / 16 + beat) % 3 === 0 ? disco[i] : '#2a1a4a';
          ctx.fillRect(x, y, 15, 15);
        }
      }
      // Disco ball
      ctx.fillStyle = '#ccc';
      ctx.fillRect(VIEW.width / 2 - 1, 0, 2, 8);
      ctx.fillStyle = '#e9ecef';
      ctx.fillRect(VIEW.width / 2 - 6, 8, 12, 10);
      ctx.fillStyle = disco[beat % disco.length];
      ctx.fillRect(VIEW.width / 2 - 4 + (beat % 3) * 3, 10 + (beat % 2) * 4, 2, 2);

      // Dancers
      const bounce = 1 - beatPhase;
      const posing = poseTime < 0.25 ? pose : -1;
      const youX = VIEW.width / 2 - 70;
      drawCharacter(ctx, PLAYER, youX + (posing === 0 ? -4 : posing === 3 ? 4 : 0), 196, {
        flip: posing === 0,
        bounce: posing === 1 ? 1 : bounce * 0.6,
        hop: posing === 2 ? 8 : 0,
      });
      drawCharacter(ctx, JELLY, VIEW.width / 2 + 70, 196, { flip: true, bounce: bounce * 0.8, hop: beat % 4 === 0 ? bounce * 6 : 0, crown: !game.medals.dance });

      // Target arrows at the top
      LANES.forEach((lane, i) => {
        drawArrow(ctx, flash[i] > 0.5 ? lane.sprite : lane.target, laneX(i), LINE_Y, lane.turn);
      });
      // Floating arrows
      for (const s of steps) {
        if (s.done && !s.missed) continue;
        const y = LINE_Y + (s.t - songTime) * SPEED;
        if (y > VIEW.height + 10 || y < -10) continue;
        drawArrow(ctx, LANES[s.lane].sprite, laneX(s.lane), Math.round(y), LANES[s.lane].turn, s.missed ? 0.3 : 1);
      }

      const last = pops[pops.length - 1];
      if (last && last.t < 0.5) drawText(ctx, last.text, VIEW.width / 2, 70 - last.t * 10, { align: 'center', color: last.color });
      if (combo >= 5) drawText(ctx, `${combo} COMBO`, VIEW.width / 2, 84, { align: 'center', color: '#fff' });

      drawText(ctx, `SCORE ${score}`, 8, 8, { color: score > JELLY_SCORE ? '#ffec27' : '#fff' });
      drawText(ctx, `JELLY ${JELLY_SCORE}`, VIEW.width - 8, 8, { align: 'right', color: '#ff70c0' });
      if (songTime < 4) drawText(ctx, 'PRESS THE ARROW WHEN IT HITS THE TOP!', VIEW.width / 2, 120, { align: 'center' });
      if (phase === 'done') drawText(ctx, won ? 'YOU WIN!' : 'JELLY WINS...', VIEW.width / 2, 110, { align: 'center', size: 16, color: won ? '#ffec27' : '#ff6b6b' });

      if (dialog) drawDialog(ctx, dialog);
    },
  };
}

function drawArrow(ctx, sprite, x, y, turn, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.drawImage(sprite, -5, -5);
  ctx.restore();
}
