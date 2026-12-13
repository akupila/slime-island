// This is where the game starts!
import '@fontsource/press-start-2p';
import { input } from './input.js';
import { startMusic, toggleMusic, setTempo } from './music.js';
import { ISLANDS } from './islands.js';
import { createIsland } from './scenes/island.js';
import { createRace } from './scenes/race.js';
import { createRocks } from './scenes/rocks.js';
import { createSail } from './scenes/sail.js';
import { createSnowball } from './scenes/snowball.js';
import { createLava } from './scenes/lava.js';
import { createSurf } from './scenes/surf.js';
import { createHoops } from './scenes/hoops.js';
import { createDance, DANCE_TEMPO } from './scenes/dance.js';

// Every challenge: which scene it uses and how fast the music plays
const CHALLENGES = {
  race: { create: createRace, tempo: 175 },
  rocks: { create: createRocks, tempo: 160 },
  snow: { create: createSnowball, tempo: 160 },
  lava: { create: createLava, tempo: 180 },
  surf: { create: createSurf, tempo: 150 },
  hoops: { create: createHoops, tempo: 155 },
  dance: { create: createDance, tempo: DANCE_TEMPO },
};

import { VIEW } from './pixel.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Make the game fill the whole browser window.
// It's always 240 pixels tall; the width depends on the window's shape.
function resize() {
  const shape = window.innerWidth / window.innerHeight;
  VIEW.width = Math.max(240, Math.min(560, Math.round(VIEW.height * shape)));
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  ctx.imageSmoothingEnabled = false;
}
resize();
window.addEventListener('resize', resize);

const islandScenes = {}; // each island is only built the first time you visit it
function getIsland(id) {
  if (!islandScenes[id]) islandScenes[id] = createIsland(game, ISLANDS[id]);
  return islandScenes[id];
}

const game = {
  // Medals are saved in the browser, so you keep them when the page reloads
  medals: { race: false, rocks: false, dance: false, snow: false, lava: false, surf: false, hoops: false, ...JSON.parse(localStorage.getItem('medals') || '{}') },
  current: 'slime',
  scene: null,

  startChallenge(id) {
    const done = (won) => {
      if (won) {
        this.medals[id] = true;
        localStorage.setItem('medals', JSON.stringify(this.medals));
      }
      this.scene = getIsland(this.current);
      this.scene.returnFromChallenge();
      setTempo(ISLANDS[this.current].tempo);
    };
    const challenge = CHALLENGES[id];
    if (!challenge) return;
    this.scene = challenge.create(this, done);
    setTempo(challenge.tempo);
  },

  sailTo(id) {
    setTempo(120);
    this.scene = createSail(ISLANDS[id].name, () => {
      this.current = id;
      this.scene = getIsland(id);
      this.scene.arrive();
      setTempo(ISLANDS[id].tempo);
    });
  },
};

game.scene = getIsland('slime');

// Shortcuts for testing:
//   localhost:5173/?play=race (or rocks, snow, lava, surf, hoops) jumps straight into a challenge
//   localhost:5173/?island=snowy (or volcano, tropical, city) starts on another island
const params = new URLSearchParams(location.search);
if (params.get('island') && ISLANDS[params.get('island')]) {
  game.current = params.get('island');
  game.scene = getIsland(game.current);
}
if (params.get('play')) game.startChallenge(params.get('play'));

// Music starts on the first key press (browsers need that). M turns it on/off.
window.addEventListener('keydown', (e) => {
  startMusic();
  if (e.code === 'KeyM') toggleMusic();
  // F = real fullscreen (press Esc to leave)
  if (e.code === 'KeyF') {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  }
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
