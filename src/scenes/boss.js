// ROBO SHOWDOWN: the final boss battle against BOLTZ!
// Move with the arrows, throw goo balls with SPACE. Dodge his bolts and lasers!
import { input } from '../input.js';
import { byDifficulty } from '../difficulty.js';
import { PLAYER, BOLTZ, drawCharacter } from '../sprites.js';
import { VIEW, drawText } from '../pixel.js';
import { createDialog, updateDialog, drawDialog } from '../dialog.js';

// These are set by the difficulty when the fight starts (see createBoss)
let BOLTZ_HP = 14;
let HEARTS = 6;
let SHOOT_WAIT = 1.2; // seconds between bolts
let BOLT_SPEED = 120;
let LASER_WAIT = 7; // seconds between lasers
let WARNING = 1.4; // how long the red warning line flashes
const BOLTZ_Y = 66;
const AREA_TOP = 130; // you can move between here and the bottom
const AREA_BOTTOM = 222;

export function createBoss(game, onFinish) {
  BOLTZ_HP = byDifficulty(game, { easy: 10, normal: 14, hard: 20 });
  HEARTS = byDifficulty(game, { easy: 8, normal: 6, hard: 5 });
  SHOOT_WAIT = byDifficulty(game, { easy: 1.6, normal: 1.2, hard: 0.95 });
  BOLT_SPEED = byDifficulty(game, { easy: 95, normal: 120, hard: 150 });
  LASER_WAIT = byDifficulty(game, { easy: 9, normal: 7, hard: 5.5 });
  WARNING = byDifficulty(game, { easy: 1.8, normal: 1.4, hard: 1.1 });
  const you = { x: VIEW.width / 2, y: 200, facing: 1, anim: 0, hearts: HEARTS, safe: 0, cooldown: 0 };
  const boltz = { x: VIEW.width / 2, target: VIEW.width / 2, hp: BOLTZ_HP, hurt: 0, shootIn: 2, laserIn: 5 };
  const goo = []; // your goo balls
  const bolts = []; // Boltz's lightning bolts
  let laser = null; // { y, t }
  const pops = [];
  const sparks = [];
  let phase = 'intro';
  let clock = 0;
  let time = 0;
  let dialog = createDialog('BOLTZ', ['BEEP BOOP! WELCOME TO THE ROBO SHOWDOWN!', 'Dodge my bolts and lasers... if you CAN!', 'Throw goo at me with SPACE. Not that it will help! HA HA HA!'], () => { phase = 'fight'; dialog = null; });

  const angry = () => boltz.hp <= Math.floor(BOLTZ_HP / 2);

  function hurtYou() {
    if (you.safe > 0) return;
    you.hearts--;
    you.safe = 1.3;
    pops.push({ text: 'ZAP!', x: you.x, y: you.y - 30, t: 0 });
  }

  return {
    update(dt) {
      time += dt;
      for (const p of pops) p.t += dt;
      for (const s of sparks) {
        s.t += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 200 * dt;
      }

      if (dialog) {
        updateDialog(dialog, dt);
        return;
      }

      if (phase === 'fight') {
        // You
        you.safe -= dt;
        you.cooldown -= dt;
        let dx = 0, dy = 0;
        if (input.left()) dx -= 1;
        if (input.right()) dx += 1;
        if (input.up()) dy -= 1;
        if (input.down()) dy += 1;
        if (dx || dy) {
          const len = Math.hypot(dx, dy);
          you.x = Math.max(12, Math.min(VIEW.width - 12, you.x + (dx / len) * 105 * dt));
          you.y = Math.max(AREA_TOP + 12, Math.min(AREA_BOTTOM, you.y + (dy / len) * 105 * dt));
          if (dx) you.facing = dx;
          you.anim += dt * 14;
        }
        if (input.justPressed('Space') && you.cooldown <= 0) {
          goo.push({ x: you.x, y: you.y - 14 });
          you.cooldown = 0.3;
        }

        // Boltz zooms around
        boltz.hurt -= dt;
        if (Math.abs(boltz.x - boltz.target) < 4) boltz.target = 24 + Math.random() * (VIEW.width - 48);
        const speed = angry() ? 80 : 55;
        boltz.x += Math.sign(boltz.target - boltz.x) * Math.min(speed * dt, Math.abs(boltz.target - boltz.x));

        // Boltz shoots bolts down (three at once when he's angry!)
        boltz.shootIn -= dt;
        if (boltz.shootIn <= 0) {
          const spread = angry() ? [-40, 0, 40] : [0];
          for (const vx of spread) bolts.push({ x: boltz.x, y: BOLTZ_Y, vx, vy: BOLT_SPEED });
          boltz.shootIn = angry() ? SHOOT_WAIT * 0.8 : SHOOT_WAIT;
        }

        // Laser: a warning line, then ZAP across the whole screen
        boltz.laserIn -= dt;
        if (!laser && boltz.laserIn <= 0) {
          laser = { y: Math.round(Math.max(AREA_TOP + 14, Math.min(AREA_BOTTOM - 4, you.y - 6))), t: 0 };
          boltz.laserIn = angry() ? LASER_WAIT * 0.7 : LASER_WAIT;
        }
        if (laser) {
          laser.t += dt;
          if (laser.t > WARNING && laser.t < WARNING + 0.4 && Math.abs(you.y - 6 - laser.y) < 8) hurtYou();
          if (laser.t > WARNING + 0.4) laser = null;
        }

        for (const g of goo) {
          g.y -= 240 * dt;
          if (!g.gone && Math.abs(g.x - boltz.x) < 13 && g.y < BOLTZ_Y && g.y > BOLTZ_Y - 26) {
            g.gone = true;
            boltz.hp--;
            boltz.hurt = 0.15;
            for (let i = 0; i < 5; i++) sparks.push({ x: boltz.x, y: BOLTZ_Y - 12, vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 80, t: 0 });
            if (boltz.hp === Math.floor(BOLTZ_HP / 2)) pops.push({ text: 'BOLTZ IS ANGRY!', x: VIEW.width / 2, y: 110, t: 0 });
          }
          if (g.y < -10) g.gone = true;
        }
        for (const b of bolts) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (Math.abs(b.x - you.x) < 8 && Math.abs(b.y - (you.y - 7)) < 9) {
            b.gone = true;
            hurtYou();
          }
          if (b.y > VIEW.height + 10) b.gone = true;
        }
        for (const list of [goo, bolts]) for (let i = list.length - 1; i >= 0; i--) if (list[i].gone) list.splice(i, 1);

        if (boltz.hp <= 0) {
          phase = 'won';
          clock = 0;
          laser = null;
          bolts.length = 0;
        } else if (you.hearts <= 0) {
          phase = 'lost';
          clock = 0;
          laser = null;
        }
        return;
      }

      // Won or lost
      clock += dt;
      if (phase === 'won' && clock < 2 && Math.random() < 0.5) {
        sparks.push({ x: boltz.x + (Math.random() - 0.5) * 20, y: BOLTZ_Y - Math.random() * 24, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 120, t: 0 });
      }
      if (clock > 2 && !dialog) {
        const won = phase === 'won';
        dialog = won
          ? createDialog('BOLTZ', ['BZZT... SYSTEM ERROR... BZZT...', 'I... LOST?! To a little BLOB?!', 'My cheating circuits are... fried... BEEP... boop...'], () => onFinish(true))
          : createDialog('BOLTZ', ['HA HA HA! BEEP BOOP! I WIN!', 'Tip... no wait, robots do not give tips!', 'Okay fine: watch for the flashing red line and move away from it!'], () => onFinish(false));
      }
    },

    draw(ctx) {
      // City rooftop at night
      ctx.fillStyle = '#10102a';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 30; i++) ctx.fillRect((i * 97) % VIEW.width, (i * 31) % 100, 1, 1);
      for (let x = 0, i = 0; x < VIEW.width; x += 28, i++) {
        const h = 30 + ((i * 41) % 40);
        ctx.fillStyle = '#1d1d40';
        ctx.fillRect(x, 120 - h, 26, h);
        ctx.fillStyle = '#ffe066';
        if (i % 2) ctx.fillRect(x + 6, 130 - h, 3, 4);
      }
      // Rooftop floor
      ctx.fillStyle = '#495057';
      ctx.fillRect(0, 120, VIEW.width, VIEW.height - 120);
      ctx.fillStyle = '#3d444b';
      for (let y = 128; y < VIEW.height; y += 16) ctx.fillRect(0, y, VIEW.width, 1);
      ctx.fillStyle = '#ffd43b';
      for (let x = 0; x < VIEW.width; x += 16) ctx.fillRect(x, AREA_TOP, 8, 2);

      // Laser warning and laser
      if (laser) {
        if (laser.t < WARNING) {
          if (Math.floor(laser.t * 10) % 2 === 0) {
            ctx.fillStyle = 'rgba(255,46,77,0.6)';
            ctx.fillRect(0, laser.y - 1, VIEW.width, 2);
          }
        } else {
          ctx.fillStyle = '#ff2e4d';
          ctx.fillRect(0, laser.y - 4, VIEW.width, 8);
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, laser.y - 1, VIEW.width, 2);
        }
      }

      // Boltz hovers with jets
      if (!(phase === 'won' && clock > 1.6)) {
        const hover = Math.round(Math.sin(time * 4) * 2);
        ctx.fillStyle = Math.floor(time * 20) % 2 ? '#ff922b' : '#ffd43b';
        ctx.fillRect(Math.round(boltz.x) - 7, BOLTZ_Y + 1 + hover, 3, 4);
        ctx.fillRect(Math.round(boltz.x) + 4, BOLTZ_Y + 1 + hover, 3, 4);
        const shake = phase === 'won' ? Math.round(Math.sin(time * 50) * 2) : 0;
        if (boltz.hurt <= 0 || Math.floor(time * 30) % 2) drawCharacter(ctx, BOLTZ, boltz.x + shake, BOLTZ_Y + hover, { hop: 0 });
      }

      if (you.safe <= 0 || Math.floor(time * 12) % 2 === 0) {
        drawCharacter(ctx, PLAYER, you.x, you.y, { flip: you.facing < 0, bounce: Math.abs(Math.sin(you.anim)) / 2 });
      }

      for (const g of goo) {
        ctx.fillStyle = '#0f4d17';
        ctx.fillRect(Math.round(g.x) - 3, Math.round(g.y) - 3, 6, 6);
        ctx.fillStyle = '#7dff8a';
        ctx.fillRect(Math.round(g.x) - 2, Math.round(g.y) - 2, 4, 4);
      }
      for (const b of bolts) {
        ctx.fillStyle = '#ffd43b';
        const bx = Math.round(b.x), by = Math.round(b.y);
        ctx.fillRect(bx - 1, by - 6, 3, 3);
        ctx.fillRect(bx, by - 3, 3, 3);
        ctx.fillRect(bx - 1, by, 3, 3);
        ctx.fillStyle = '#fff';
        ctx.fillRect(bx, by - 2, 1, 2);
      }
      for (const s of sparks) if (s.t < 0.6) {
        ctx.fillStyle = s.t < 0.3 ? '#ffd43b' : '#ff922b';
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
      }
      for (const p of pops) if (p.t < 1) drawText(ctx, p.text, p.x, p.y - p.t * 20, { align: 'center', color: '#ff2e4d' });

      // Boltz health bar
      drawText(ctx, 'BOLTZ', 8, 8, { color: '#ff2e4d' });
      ctx.fillStyle = '#222';
      ctx.fillRect(52, 8, VIEW.width - 60, 8);
      ctx.fillStyle = angry() ? '#ff2e4d' : '#ffd43b';
      ctx.fillRect(53, 9, Math.round(((VIEW.width - 62) * Math.max(0, boltz.hp)) / BOLTZ_HP), 6);
      // Your hearts
      for (let i = 0; i < HEARTS; i++) {
        ctx.fillStyle = i < you.hearts ? '#ff2e4d' : '#444';
        const hx = 8 + i * 12, hy = 22;
        ctx.fillRect(hx, hy, 3, 2);
        ctx.fillRect(hx + 4, hy, 3, 2);
        ctx.fillRect(hx, hy + 2, 7, 2);
        ctx.fillRect(hx + 1, hy + 4, 5, 1);
        ctx.fillRect(hx + 2, hy + 5, 3, 1);
        ctx.fillRect(hx + 3, hy + 6, 1, 1);
      }

      if (phase === 'fight' && time < 12) drawText(ctx, 'ARROWS = MOVE  SPACE = THROW GOO', VIEW.width / 2, 108, { align: 'center' });
      if (phase === 'won') drawText(ctx, 'YOU BEAT BOLTZ!', VIEW.width / 2, 100, { align: 'center', size: 16, color: '#ffec27' });
      if (phase === 'lost') drawText(ctx, 'BOLTZ WINS...', VIEW.width / 2, 100, { align: 'center', size: 16, color: '#ff6b6b' });

      if (dialog) drawDialog(ctx, dialog);
    },
  };
}
