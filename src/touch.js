// On-screen buttons for phones and tablets: a joystick on the left, buttons on the right.
// They "press" the same keys as the keyboard, so every game works with them.
import { pressKey, releaseKey } from './input.js';

const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];

// showU() says when to show the U (unicorn) button
export function setupTouch({ showU }) {
  const box = document.createElement('div');
  box.id = 'touch';
  box.innerHTML = `
    <div id="stick"><div id="knob"></div></div>
    <div id="buttons">
      <button id="btn-u" aria-label="Unicorn (U)">U</button>
      <button id="btn-a" aria-label="Action (Space)">A</button>
    </div>`;
  document.body.appendChild(box);

  // Only show the buttons once someone actually touches the screen
  const show = () => document.body.classList.add('touching');
  window.addEventListener('touchstart', show, { passive: true });

  // --- The joystick: drag your thumb, the arrow keys follow ---
  const stick = box.querySelector('#stick');
  const knob = box.querySelector('#knob');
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
    if (dx < -dead) want.add('ArrowLeft');
    if (dx > dead) want.add('ArrowRight');
    if (dy < -dead) want.add('ArrowUp');
    if (dy > dead) want.add('ArrowDown');
    for (const k of ARROWS) {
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
  setInterval(() => { u.style.visibility = showU() ? 'visible' : 'hidden'; }, 300);
}
