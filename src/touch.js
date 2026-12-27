// On-screen buttons for phones and tablets: a joystick on the left, buttons on the right.
// They "press" the same keys as the keyboard, so every game works with them.
// In 2-player games there are TWO joysticks: left = player 1 (W A S D keys), right = player 2 (arrow keys).
import { pressKey, releaseKey, P1, P2 } from './input.js';

const ARROWS = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };

// showU() says when to show the U (unicorn) button, twoPlayers() says when to show two joysticks
export function setupTouch({ showU, twoPlayers }) {
  const box = document.createElement('div');
  box.id = 'touch';
  box.innerHTML = `
    <div id="stick" class="stick"><div class="knob"></div></div>
    <div id="stick2" class="stick"><div class="knob"></div><span>P2</span></div>
    <div id="buttons">
      <button id="btn-u" aria-label="Unicorn (U)">U</button>
      <button id="btn-a" aria-label="Action (Space)">A</button>
    </div>`;
  document.body.appendChild(box);

  // Only show the buttons once someone actually touches the screen
  const show = () => document.body.classList.add('touching');
  window.addEventListener('touchstart', show, { passive: true });

  // --- Joysticks: drag your thumb, the keys follow ---
  const p1 = joystick(box.querySelector('#stick'), ARROWS);
  joystick(box.querySelector('#stick2'), P2);

  // --- Buttons: A = SPACE, U = unicorn ---
  for (const [id, code] of [['#btn-a', 'Space'], ['#btn-u', 'KeyU']]) {
    const b = box.querySelector(id);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.classList.add('down');
      pressKey(code);
    });
    const up = () => { b.classList.remove('down'); releaseKey(code); };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('pointerleave', up);
  }
  // Fullscreen button: only where the phone/browser allows fullscreen (not iPhones, sadly)
  const root = document.documentElement;
  const goFull = root.requestFullscreen || root.webkitRequestFullscreen;
  if (goFull && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    const full = document.createElement('button');
    full.id = 'btn-full';
    full.textContent = 'FULL';
    full.setAttribute('aria-label', 'Fullscreen');
    box.appendChild(full);
    full.addEventListener('click', () => {
      try {
        const p = goFull.call(root);
        if (p && p.catch) p.catch(() => {});
        screen.orientation?.lock?.('landscape').catch(() => {});
      } catch {
        // not allowed here
      }
    });
    document.addEventListener('fullscreenchange', () => {
      full.style.display = document.fullscreenElement ? 'none' : '';
    });
  }

  const u = box.querySelector('#btn-u');
  let wasTwo = false;
  setInterval(() => {
    u.style.visibility = showU() ? 'visible' : 'hidden';
    // 2 players: the left stick is player 1 (W A S D), and the right stick shows up for player 2
    const two = twoPlayers();
    if (two !== wasTwo) {
      wasTwo = two;
      p1.letGo();
      p1.keys = two ? P1 : ARROWS;
      document.body.classList.toggle('two-players', two);
    }
  }, 200);
}

// One joystick. keys = which keys it presses ({ left, right, up, down })
function joystick(stick, keys) {
  const knob = stick.querySelector('.knob');
  const me = { keys, letGo };
  let stickId = null;
  const held = new Set();
  function aim(e) {
    const r = stick.getBoundingClientRect();
    const max = r.width / 2;
    let dx = e.clientX - (r.left + max), dy = e.clientY - (r.top + max);
    const len = Math.hypot(dx, dy);
    if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const dead = max * 0.3; // small moves in the middle do nothing
    const want = new Set();
    if (dx < -dead) want.add(me.keys.left);
    if (dx > dead) want.add(me.keys.right);
    if (dy < -dead) want.add(me.keys.up);
    if (dy > dead) want.add(me.keys.down);
    for (const k of new Set([...held, ...want])) {
      if (want.has(k) && !held.has(k)) { pressKey(k); held.add(k); }
      if (!want.has(k) && held.has(k)) { releaseKey(k); held.delete(k); }
    }
  }
  function letGo() {
    stickId = null;
    knob.style.transform = '';
    for (const k of held) releaseKey(k);
    held.clear();
  }
  stick.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    aim(e);
  });
  stick.addEventListener('pointermove', (e) => { if (e.pointerId === stickId) aim(e); });
  stick.addEventListener('pointerup', letGo);
  stick.addEventListener('pointercancel', letGo);
  return me;
}
