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
