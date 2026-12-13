// This is where the game starts!
import '@fontsource/press-start-2p';
import { input } from './input.js';
import { startMusic, toggleMusic, setTempo } from './music.js';
import { createIsland } from './scenes/island.js';
import { createRace } from './scenes/race.js';
import { createRocks } from './scenes/rocks.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const game = {
  medals: { race: false, rocks: false, dance: false },
  scene: null,

  startChallenge(id) {
    const done = (won) => {
      if (won) this.medals[id] = true;
      this.backToIsland();
    };
    if (id === 'race') {
      this.scene = createRace(this, done);
      setTempo(175);
    } else if (id === 'rocks') {
      this.scene = createRocks(this, done);
      setTempo(160);
    }
  },

  backToIsland() {
    this.scene = island;
    island.enter();
    setTempo(150);
  },
};

const island = createIsland(game);
game.scene = island;

// Shortcut for testing: open localhost:5173/?play=race (or ?play=rocks) to jump straight into a challenge
const play = new URLSearchParams(location.search).get('play');
if (play) game.startChallenge(play);

// Music starts on the first key press (browsers need that). M turns it on/off.
window.addEventListener('keydown', (e) => {
  startMusic();
  if (e.code === 'KeyM') toggleMusic();
});

// Wait for the pixel font before drawing text
document.fonts.load('8px "Press Start 2P"');

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.scene.update(dt);
  game.scene.draw(ctx);
  input.endFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
