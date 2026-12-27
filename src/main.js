// This is where the game starts!
import '@fontsource/press-start-2p';
import { input } from './input.js';
import { startMusic, toggleMusic, playSong, setMenuMusic, pauseMusic, unlockAudio, isMuted, playSound } from './music.js';
import { load, store, forget } from './storage.js';
import { setupTouch } from './touch.js';
import { watchForUpdates } from './update.js';
import { DIFFICULTIES } from './difficulty.js';
import { createMenu, updateMenu, drawMenu, setSkipText } from './dialog.js';
import { DEV_CODE, createCodePad, updateCodePad, drawCodePad, tapCodePad, unlockEverything } from './devmode.js';
import { ISLANDS, WORLD } from './islands.js';
import { NIGHT_START, CYCLE, isNight } from './night.js';
import { createIsland, menuButton } from './scenes/island.js';
import { createRace } from './scenes/race.js';
import { createRocks } from './scenes/rocks.js';
import { createCrossing } from './scenes/crossing.js';
import { createSki } from './scenes/ski.js';
import { createSoccer } from './scenes/vs-soccer.js';
import { createPaint } from './scenes/vs-paint.js';
import { createSumo } from './scenes/vs-sumo.js';
import { createCoins } from './scenes/vs-coins.js';
import { createSled } from './scenes/vs-sled.js';
import { createSnowball } from './scenes/snowball.js';
import { createLava } from './scenes/lava.js';
import { createSurf } from './scenes/surf.js';
import { createHoops } from './scenes/hoops.js';
import { createDance, DANCE_TEMPO } from './scenes/dance.js';
import { createDojo } from './scenes/dojo.js';
import { createRoom } from './scenes/room.js';
import { createTeamSelect } from './scenes/teamselect.js';
import { teamBase, hatShop, cave } from './rooms.js';
import { TEAMS, POINTS_FOR_WIN, questCheck } from './teams.js';
import { setPlayerHat, PET_COLORS } from './sprites.js';
import { drawText } from './pixel.js';
import { createBoss } from './scenes/boss.js';
import { createIntro, createEnding } from './story.js';

// Every challenge: which scene it uses and how fast the music plays
const CHALLENGES = {
  race: { create: createRace, tempo: 175 },
  rocks: { create: createRocks, tempo: 160 },
  snow: { create: createSnowball, tempo: 160 },
  lava: { create: createLava, tempo: 180 },
  surf: { create: createSurf, tempo: 150 },
  hoops: { create: createHoops, tempo: 155 },
  ski: { create: createSki, tempo: 170 },
  dance: { create: createDance, tempo: DANCE_TEMPO },
};

// 2-PLAYER games (Player 1 = W A S D, Player 2 = arrow keys). Just for fun: no medals.
const VS_GAMES = {
  soccer: { name: 'SLIME SOCCER', create: createSoccer, tempo: 160 },
  paint: { name: 'PAINT BATTLE', create: createPaint, tempo: 170 },
  sumo: { name: 'SLIME SUMO', create: createSumo, tempo: 150 },
  coins: { name: 'COIN GRAB', create: createCoins, tempo: 170 },
  sled: { name: '2-PLAYER SLED', create: createSled, tempo: 175 },
  race: { name: 'RUNNING RACE', create: (g, done) => createRace(g, done, true), tempo: 170 },
  snow: { name: 'SNOWBALL FIGHT', create: (g, done) => createSnowball(g, done, true), tempo: 150 },
  lava: { name: 'LAVA DODGE', create: (g, done) => createLava(g, done, true), tempo: 160 },
};

import { VIEW } from './pixel.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Make the game fill the whole browser window.
// It's always 240 pixels tall; the width depends on the window's shape.
// The game thinks in tiny pixels (240 tall), but the canvas is drawn SCALE times bigger
// so text and pixel art come out sharp on phones and big screens.
let SCALE = 1;
const MAX_WIDTH = 560; // wider than this and the game gets black bars instead of stretching

function resize() {
  // Measure the space the canvas gets (it stays out of the phone's notch and home bar)
  for (const k of ['height', 'bottom', 'width', 'left', 'right']) canvas.style[k] = '';
  const box = canvas.getBoundingClientRect();
  const W = box.width || window.innerWidth, H = box.height || window.innerHeight;
  // Phone held upright? Then the game is a square at the top (with the touch buttons below it)
  const upright = window.innerWidth < window.innerHeight;
  document.body.classList.toggle('upright', upright);
  let showW = W, showH = upright ? W : H;
  VIEW.width = Math.max(240, Math.min(MAX_WIDTH, Math.round((VIEW.height * showW) / showH)));
  if (upright) {
    canvas.style.height = `${showH}px`;
    canvas.style.bottom = 'auto';
  } else if (showW / showH > MAX_WIDTH / VIEW.height) {
    // Super wide screen: keep the right shape, centered, with black bars on the sides
    const w = (showH * MAX_WIDTH) / VIEW.height;
    canvas.style.width = `${w}px`;
    canvas.style.left = `${box.left + (W - w) / 2}px`;
    canvas.style.right = 'auto';
    showW = w;
  }
  // Draw at about the screen's real pixel size (whole numbers only, so every pixel is the same size)
  const screenPixels = showH * (window.devicePixelRatio || 1);
  SCALE = Math.max(1, Math.min(6, Math.round(screenPixels / VIEW.height)));
  canvas.width = VIEW.width * SCALE;
  canvas.height = VIEW.height * SCALE;
  // If the canvas is almost exactly the screen size, smooth the tiny last stretch (no wobbly letters).
  // If it still has to be blown up a lot (or by an exact whole number), keep the pixels sharp.
  const stretch = screenPixels / canvas.height;
  const exact = Math.abs(stretch - Math.round(stretch)) < 0.03;
  canvas.style.imageRendering = exact || stretch >= 1.5 ? '' : 'auto';
  ctx.imageSmoothingEnabled = false;
}
resize();
window.addEventListener('resize', resize);

const islandScenes = {}; // each island is only built the first time you visit it
function getIsland(id) {
  if (!islandScenes[id]) islandScenes[id] = createIsland(game, ISLANDS[id]);
  return islandScenes[id];
}

// Everything we remember between visits (saved in the browser)
const saved = load('progress', {});

const game = {
  medals: { race: false, rocks: false, dance: false, snow: false, lava: false, surf: false, hoops: false, ski: false, ...load('medals', {}) },
  trophies: load('trophies', {}), // from Sensei in the dojo
  team: saved.team || null, // grape, lime, berry or lemon
  teamPoints: saved.teamPoints || 0,
  playSeconds: saved.playSeconds || 0, // how long you've played (the other teams get points over time)
  quest: saved.quest || null,
  questDay: saved.questDay || null,
  questsDone: saved.questsDone || 0,
  lastQuest: saved.lastQuest || null,
  gems: saved.gems || {}, // secret gems from caves
  items: saved.items || {}, // lost things you found for people (see helpers.js)
  unicorn: saved.unicorn || false, // found SPARKLE the unicorn?
  riding: saved.riding || false, // riding the unicorn right now?
  secretIsland: saved.secretIsland || false, // cracked the secret hat code?
  crystalCrown: saved.crystalCrown || false, // got the CRYSTAL CROWN on Crystal Island?
  hatCode: saved.hatCode || [], // hats tried on so far (for the secret hat code)
  pet: saved.pet || null, // your pet slime: { egg, carried } before it hatches, then { color, name, fed }
  eggHint: saved.eggHint || false, // told you about the glowing egg?
  clock: saved.clock || 0, // day and night (see night.js)
  devMode: saved.devMode || false, // DEV MODE: everything unlocked, talking skips with one press
  codePad: null, // the DEV CODE screen, when it's open
  funMode: saved.funMode || false, // FUN MODE: unicorns, bunnies, flying, confetti and easy sports!
  hat: saved.hat || null,
  story: saved.story || 0, // see story.js
  difficulty: saved.difficulty || 'normal', // easy, normal or hard
  storyOn: saved.storyOn ?? true, // story mode: ON = Boltz and the story, OFF = just islands and sports
  menu: null, // the pause menu, when it's open
  current: 'slime',
  scene: null,
  message: null, // a little message at the top of the screen

  // Remember everything in the browser, so it stays when the page reloads
  save() {
    store('medals', this.medals);
    store('trophies', this.trophies);
    const { team, teamPoints, playSeconds, quest, questDay, questsDone, lastQuest, gems, items, unicorn, riding, funMode, devMode, pet, eggHint, clock, secretIsland, crystalCrown, hatCode, hat, story, difficulty, storyOn } = this;
    store('progress', { team, teamPoints, playSeconds, quest, questDay, questsDone, lastQuest, gems, items, unicorn, riding, funMode, devMode, pet, eggHint, clock, secretIsland, crystalCrown, hatCode, hat, story, difficulty, storyOn });
  },

  toast(text) {
    this.message = { text, t: 0 };
  },

  addPoints(n) {
    if (!this.team) return;
    this.teamPoints += n;
    this.toast(`+${n} FOR TEAM ${TEAMS[this.team].name}!`);
    this.save();
  },

  // Something happened (like "win:race" or "visit:snowy"). Does it finish your quest?
  note(event) {
    if (questCheck(this, event)) {
      this.toast('QUEST DONE! GO SEE YOUR CAPTAIN!');
      this.save();
    }
  },

  backTo(door) {
    this.scene = getIsland(this.current);
    if (door) this.scene.standAtDoor(door);
    playSong('island', ISLANDS[this.current].tempo);
  },

  // Walk into a building or cave
  enter(where) {
    const leave = () => this.backTo(where);
    const [kind, id] = where.split(':');
    if (kind === 'dojo') this.scene = createDojo(this, leave);
    else if (kind === 'club') this.scene = createRoom(this, teamBase(id), leave);
    else if (kind === 'hats') this.scene = createRoom(this, hatShop, leave);
    else if (kind === 'cave') this.scene = createRoom(this, cave(id), leave);
    else return;
    if (kind === 'hats') playSong('shop');
    else playSong('island', kind === 'cave' ? 90 : 110);
    this.note(`enter:${kind}`);
  },

  startChallenge(id) {
    const done = (won) => {
      this.note(`play:${id}`);
      if (won) {
        this.medals[id] = true;
        playSound('win');
        this.note(`win:${id}`);
        this.addPoints(POINTS_FOR_WIN);
      }
      this.save();
      this.scene = getIsland(this.current);
      this.scene.returnFromChallenge();
      playSong('island', ISLANDS[this.current].tempo);
    };
    const challenge = CHALLENGES[id];
    if (!challenge) return;
    this.scene = challenge.create(this, done);
    playSong('game', challenge.tempo);
  },

  // A 2-player game! No medals or points, just for fun. Then back where you were.
  startVersus(id) {
    const back = this.scene;
    const vs = VS_GAMES[id];
    if (!vs) return;
    this.twoPlayers = true; // (phones show two joysticks)
    this.scene = vs.create(this, () => {
      this.twoPlayers = false;
      this.scene = back;
      playSong('island', ISLANDS[this.current].tempo);
    });
    playSong('party', vs.tempo);
  },

  // The ROBO SHOWDOWN against Boltz
  startBoss() {
    playSong('game', 190);
    this.scene = createBoss(this, (won) => {
      if (!won) return this.backTo(null);
      this.story = 3;
      this.save();
      playSong('island', 150);
      this.scene = createEnding(() => {
        this.addPoints(500);
        this.backTo(null);
      });
    });
  },

  // Play the story intro (only once)
  startStory() {
    this.scene = createIntro(() => {
      this.story = 1;
      this.save();
      this.scene = getIsland(this.current);
    });
  },

  // Walk across a bridge to the island next door
  crossTo(id) {
    const from = this.current;
    // Which way is the bridge? (right, left, up or down)
    const dir = Object.keys(WORLD[from] || {}).find((d) => WORLD[from][d] === id) || 'right';
    this.scene = createCrossing(ISLANDS[from], ISLANDS[id], dir, this.riding, () => {
      this.current = id;
      this.scene = getIsland(id);
      this.scene.arrive(from);
      playSong('island', ISLANDS[id].tempo);
      this.note(`visit:${id}`);
    }, this.pet);
  },
};

setPlayerHat(game.hat);
game.scene = getIsland('slime');

// First time playing? Pick a team!
if (!game.team) {
  playSong('menu'); // the team picker is like a menu too
  game.scene = createTeamSelect((team, difficulty) => {
    game.team = team;
    game.difficulty = difficulty;
    game.teamPoints = 100;
    game.save();
    game.toast(`WELCOME TO TEAM ${TEAMS[team].name}!`);
    playSong('island');
    if (game.storyOn) game.startStory();
    else game.scene = getIsland('slime');
  });
} else if (game.story === 0 && game.storyOn) {
  game.startStory();
}

// Shortcuts for testing:
//   ?play=race (or rocks, dance, snow, lava, surf, hoops) jumps straight into a challenge
//   ?island=snowy (or volcano, tropical, city) starts on another island
//   ?go=dojo (or club:grape, hats, cave:slime) goes inside a building
//   ?at=dojo (or club:grape, hats) stands outside a building
//   ?team=grape picks a team without the team screen
//   ?boss=1 starts the boss fight, ?ending=1 shows the ending
const params = new URLSearchParams(location.search);
if (params.get('team') && TEAMS[params.get('team')]) {
  game.team = params.get('team');
  game.teamPoints = game.teamPoints || 100;
  game.scene = getIsland('slime');
}
if (params.get('story')) game.story = Number(params.get('story')); // ?story=2 jumps to that part of the story
if (params.get('island') && ISLANDS[params.get('island')]) {
  game.current = params.get('island');
  game.scene = getIsland(game.current);
}
if (params.get('play')) game.startChallenge(params.get('play'));
if (params.get('vs')) game.startVersus(params.get('vs')); // ?vs=race|soccer|paint|... (see VS_GAMES)
if (params.get('go')) game.enter(params.get('go'));
if (params.get('boss')) game.startBoss(); // ?boss=1
if (params.get('touch')) document.body.classList.add('touching'); // ?touch=1 shows the phone buttons
if (params.get('ending')) game.scene = createEnding(() => game.backTo(null)); // ?ending=1
if (params.get('at')) game.scene.standAtDoor?.(params.get('at'));
if (params.get('ride')) game.unicorn = game.riding = true; // ?ride=1 rides the unicorn
if (params.get('fun')) game.funMode = true; // ?fun=1 turns on FUN MODE
if (params.get('dev')) { unlockEverything(game); } // ?dev=1 turns on DEV MODE
setSkipText(game.devMode);
if (params.get('night')) game.clock = NIGHT_START + 5; // ?night=1 starts at night
if (params.get('pet')) game.pet = params.get('pet') === 'egg' ? { egg: true, carried: 25 } : { color: params.get('pet') in PET_COLORS ? params.get('pet') : 'pink', name: 'BLOOP', fed: Number(params.get('fed') || 0) }; // ?pet=egg or ?pet=blue&fed=20
if (params.get('secret')) game.secretIsland = true; // ?secret=1 opens the secret bridge
if (params.get('cake')) game.scene.goToCake?.(params.get('cake') === 'giant'); // ?fun=1&cake=1 stands at the cake (cake=giant: already GIANT)
if (params.get('unicorn')) game.scene.goToSecret?.(); // ?island=mountain&unicorn=1 stands near the unicorn
if (params.get('from')) game.scene.arrive?.(params.get('from'));
if (params.get('egg')) game.scene.goToEgg?.(); // ?island=tropical&night=1&egg=1 stands next to the glowing egg // ?island=slime&from=city stands at the bridge from Blob City
if (params.get('menu')) openMenu(); // ?menu=1 opens the menu

// ---------- The pause MENU (press P or click the MENU button) ----------
function openMenu(index = 0) {
  const level = DIFFICULTIES[game.difficulty].name;
  game.menu = createMenu('MENU', [
    { label: 'KEEP PLAYING', value: 'resume' },
    { label: 'PAUSE', value: 'pause' },
    { label: '2 PLAYERS', value: 'versus' },
    { label: `MUSIC: ${isMuted() ? 'OFF' : 'ON'}`, value: 'music' },
    { label: `LEVEL: ${level}`, value: 'difficulty' },
    { label: `STORY: ${game.storyOn ? 'ON' : 'OFF'}`, value: 'story' },
    { label: `FUN MODE: ${game.funMode ? 'ON' : 'OFF'}`, value: 'fun' },
    { label: `DEV MODE: ${game.devMode ? 'ON' : 'OFF'}`, value: 'dev' },
    // DEV MODE tools
    ...(game.devMode ? [
      { label: 'TELEPORT', value: 'teleport' },
      { label: `TIME: ${isNight(game.clock) ? 'NIGHT' : 'DAY'}`, value: 'time' },
    ] : []),
    { label: 'RESET PROGRESS', value: 'reset' },
  ], (choice) => {
    game.menu = null;
    if (choice === 'music') {
      toggleMusic();
      openMenu(3);
    } else if (choice === 'difficulty') {
      const ids = Object.keys(DIFFICULTIES);
      game.difficulty = ids[(ids.indexOf(game.difficulty) + 1) % ids.length];
      game.save();
      openMenu(4);
    } else if (choice === 'story') {
      game.storyOn = !game.storyOn;
      game.save();
      // Turning the story on for the first time? Play the intro!
      if (game.storyOn && game.story === 0) game.startStory();
      else openMenu(5);
    } else if (choice === 'pause') {
      // Freeze everything until a key is pressed
      game.paused = true;
      pauseMusic(true);
    } else if (choice === 'versus') {
      // Only from an island (not in the middle of another game)
      if (!game.scene.island) {
        game.toast('FINISH THIS GAME FIRST!');
        return;
      }
      game.menu = createMenu('2 PLAYERS', [
        ...Object.entries(VS_GAMES).map(([id, g]) => ({ label: g.name, value: id })),
        { label: 'GO BACK', value: 'back' },
      ], (pick) => {
        game.menu = null;
        if (pick === 'back') openMenu(2);
        else game.startVersus(pick);
      });
    } else if (choice === 'fun') {
      game.funMode = !game.funMode;
      if (!game.funMode && !game.unicorn) game.riding = false; // the herd unicorn stays in FUN MODE
      game.toast(game.funMode ? 'FUN MODE! FLY, RIDE UNICORNS, PARTY!' : 'FUN MODE OFF');
      game.save();
      openMenu(6);
    } else if (choice === 'dev') {
      if (game.devMode) {
        game.devMode = false;
        setSkipText(false);
        game.save();
        openMenu(7);
        return;
      }
      // Ask for the secret code
      game.codePad = createCodePad((code) => {
        game.codePad = null;
        if (code === DEV_CODE) {
          unlockEverything(game);
          setSkipText(true);
          playSound('grow');
          game.toast('DEV MODE ON!');
        } else if (code !== null) {
          playSound('boing');
          game.toast('WRONG CODE');
        }
      });
    } else if (choice === 'time') {
      // DEV MODE: switch between day and night
      const start = game.clock - (game.clock % CYCLE);
      game.clock = isNight(game.clock) ? start + CYCLE : start + NIGHT_START + 5;
      game.save();
      openMenu(9);
    } else if (choice === 'teleport') {
      // DEV MODE: go anywhere!
      game.menu = createMenu('TELEPORT TO', [
        ...Object.values(ISLANDS).map((i) => ({ label: i.name, value: i.id })),
        { label: 'THE PET EGG', value: 'egg' },
        { label: 'THE UNICORN', value: 'unicorn' },
        { label: 'GO BACK', value: 'back' },
      ], (pick) => {
        game.menu = null;
        if (pick === 'back') return openMenu(8);
        const id = { egg: 'tropical', unicorn: 'mountain' }[pick] || pick;
        game.current = id;
        game.scene = getIsland(id);
        game.scene.arrive(null);
        if (pick === 'egg') game.scene.goToEgg();
        if (pick === 'unicorn') game.scene.goToSecret();
        playSong('island', ISLANDS[id].tempo);
        playSound('boing');
      });
    } else if (choice === 'reset') {
      game.menu = createMenu('RESET ALL?', [
        { label: 'NO, GO BACK', value: 'no' },
        { label: 'YES, RESET', value: 'yes' },
      ], (answer) => {
        game.menu = null;
        if (answer === 'yes') {
          // Forget everything and start over
          for (const key of ['medals', 'trophies', 'progress']) forget(key);
          location.reload();
        } else {
          openMenu(game.devMode ? 10 : 8);
        }
      });
    }
  });
  game.menu.index = index;
}

// Clicking: the MENU button, or an option in the menu
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * VIEW.width;
  const y = ((e.clientY - r.top) / r.height) * VIEW.height;
  startMusic();
  if (game.paused) {
    game.paused = false;
    pauseMusic(false);
    return;
  }
  if (game.codePad) {
    tapCodePad(game.codePad, x, y);
    return;
  }
  if (game.menu) {
    // Same box as drawMenu in dialog.js
    const n = game.menu.options.length;
    const w = 180, h = 26 + n * 14;
    const mx = VIEW.width - w - 8, my = VIEW.height - h - 8;
    const i = Math.floor((y - (my + 21)) / 14);
    if (x > mx && x < mx + w && i >= 0 && i < n) {
      game.menu.index = i;
      game.menu.done = true;
      game.menu.onPick(game.menu.options[i].value);
    }
  } else if (game.scene.island && ((b) => x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h + 2)(menuButton())) {
    openMenu();
  } else if (!game.scene.island && game.team && Math.abs(x - VIEW.width / 2) < 10 && y > VIEW.height - 19) {
    openMenu(); // the II button in sports
  }
});

// Switched to another tab (or app)? Stop the music. Back again? Start it again.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseMusic(true);
  else if (!game.paused) pauseMusic(false);
});

// Get the newest version of the game if the phone kept an old copy
watchForUpdates();

// Phones and tablets: on-screen joystick and buttons
setupTouch({ showU: () => game.scene.island && (game.unicorn || game.funMode), twoPlayers: () => !!game.twoPlayers });
// iPhones need a tap to turn on sound
window.addEventListener('touchend', () => {
  startMusic();
  if (!game.paused) unlockAudio();
});

// Music starts on the first key press (browsers need that). M turns it on/off.
window.addEventListener('keydown', (e) => {
  startMusic();
  if (game.paused) {
    // Any key ends the pause
    game.paused = false;
    pauseMusic(false);
    return;
  }
  if (game.codePad) return; // typing the code
  if (e.code === 'Escape' && !game.menu && !game.codePad) openMenu(); // Esc also opens the menu
  if (e.code === 'KeyM') toggleMusic();
  if (e.code === 'KeyP' && !game.menu) openMenu();
  else if (e.code === 'KeyP' && game.menu) game.menu = null;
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
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); // draw everything SCALE times bigger
  ctx.imageSmoothingEnabled = false;
  setMenuMusic(!!game.menu); // calm menu song while the menu is open
  if (game.paused) {
    // PAUSED: everything stands still
    game.scene.draw(ctx);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawText(ctx, 'PAUSED', VIEW.width / 2, 96, { align: 'center', size: 16, color: '#ffec27' });
    if (Math.floor(now / 500) % 2 === 0) drawText(ctx, 'PRESS ANY KEY TO PLAY', VIEW.width / 2, 126, { align: 'center' });
    input.endFrame();
    requestAnimationFrame(loop);
    return;
  }
  if (game.codePad) {
    // The DEV CODE screen (the game waits)
    updateCodePad(game.codePad, dt);
    game.scene.draw(ctx);
    if (game.codePad) drawCodePad(ctx, game.codePad);
  } else if (game.menu) {
    // Paused: the game stands still while the menu is open
    updateMenu(game.menu, dt);
    game.scene.draw(ctx);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (game.menu) drawMenu(ctx, game.menu);
    // Which version is this? (just above the menu box)
    if (game.menu) drawText(ctx, `VERSION ${typeof __VERSION__ === "string" ? __VERSION__ : "DEV"}`, VIEW.width - 8, VIEW.height - 8 - (26 + game.menu.options.length * 14) - 11, { align: 'right', color: '#adb5bd' });
  } else {
    game.scene.update(dt);
    game.scene.draw(ctx);
    // A little pause button (II) in sports and games, to open the menu
    if (!game.scene.island && game.team) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(Math.round(VIEW.width / 2 - 8), VIEW.height - 17, 16, 14);
      ctx.fillStyle = '#1d2b53';
      ctx.fillRect(Math.round(VIEW.width / 2 - 7), VIEW.height - 16, 14, 12);
      ctx.fillStyle = '#fff';
      ctx.fillRect(Math.round(VIEW.width / 2 - 3), VIEW.height - 14, 2, 8);
      ctx.fillRect(Math.round(VIEW.width / 2 + 1), VIEW.height - 14, 2, 8);
    }
  }

  // Count play time (and save it now and then)
  if (game.team) {
    game.playSeconds += dt;
    if (Math.floor(game.playSeconds) % 10 === 0 && Math.floor(game.playSeconds - dt) % 10 !== 0) game.save();
  }

  // Little message at the top
  if (game.message) {
    game.message.t += dt;
    if (game.message.t > 3) game.message = null;
    else if (Math.floor(game.message.t * 4) % 4 !== 3 || game.message.t > 1) drawText(ctx, game.message.text, VIEW.width / 2, 34, { align: 'center', color: '#ffec27' });
  }
  input.endFrame();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
