// Keeps track of which keys are pressed right now.
const down = new Set();
const pressedThisFrame = new Set();

window.addEventListener('keydown', (e) => {
  if (!down.has(e.code)) pressedThisFrame.add(e.code);
  down.add(e.code);
  // Stop arrow keys and space from scrolling the page
  if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
});
window.addEventListener('keyup', (e) => down.delete(e.code));

// The on-screen touch buttons (touch.js) "press" keys too
export function pressKey(code) {
  if (!down.has(code)) pressedThisFrame.add(code);
  down.add(code);
}
export function releaseKey(code) {
  down.delete(code);
}

export const input = {
  left: () => down.has('ArrowLeft') || down.has('KeyA'),
  right: () => down.has('ArrowRight') || down.has('KeyD'),
  up: () => down.has('ArrowUp') || down.has('KeyW'),
  down: () => down.has('ArrowDown') || down.has('KeyS'),
  // True only on the frame the key was first pressed
  justPressed: (code) => pressedThisFrame.has(code),
  // True while the key is held down
  held: (code) => down.has(code),
  endFrame: () => pressedThisFrame.clear(),
};

// Keys for 2-player games: Player 1 uses W A S D, Player 2 uses the arrow keys
export const P1 = { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS' };
export const P2 = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' };
