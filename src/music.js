// Our own retro chiptune song, made with code (no music files needed!).
// Press M to turn the music on or off.

let ac = null;
let master = null;
let noise = null;
let step = 0;
let nextTime = 0;
let tempo = 150;
let muted = false;
const VOLUME = 0.12;

// Notes are numbers: 60 = middle C, 62 = D, 64 = E ... (null = quiet)
// Each song has 8 bars with 8 notes each, and one bass note per bar.
//   wave  = how the melody sounds ('square' = beepy, 'triangle' = soft, 'sawtooth' = buzzy)
//   drums = 'normal', 'soft', 'shuffle' or 'drive'
const SONGS = {
  // The island song (our very first song!)
  island: {
    tempo: 150, wave: 'square', drums: 'normal',
    lead: [
      69, null, 74, null, 77, 76, 74, 72,
      74, null, null, 77, null, 74, 70, null,
      72, null, 77, null, 81, 79, 77, 81,
      79, null, null, 76, null, 72, 76, 79,
      77, 76, 74, null, 69, null, 74, 76,
      77, null, 74, null, 77, 79, 77, 74,
      72, null, 69, null, 72, 74, 72, 69,
      67, null, 72, null, 76, null, 79, null,
    ],
    bass: [38, 34, 41, 36, 38, 34, 41, 36],
  },
  // MENU: calm and dreamy
  menu: {
    tempo: 92, wave: 'triangle', drums: 'soft',
    lead: [
      72, null, 76, null, 79, null, 76, null,
      74, null, 77, null, 81, null, 77, null,
      72, null, 76, null, 79, null, 84, null,
      83, null, 79, null, 74, null, null, null,
      69, null, 72, null, 76, null, 72, null,
      71, null, 74, null, 77, null, 74, null,
      72, null, 76, null, 79, null, 76, 72,
      74, null, null, null, 72, null, null, null,
    ],
    bass: [48, 50, 48, 43, 45, 43, 48, 43],
  },
  // HAT SHOP: a bouncy shopping tune
  shop: {
    tempo: 128, wave: 'square', drums: 'shuffle', short: true,
    lead: [
      77, null, 81, 84, null, 81, 77, null,
      79, null, 82, 86, null, 82, 79, null,
      81, 79, 77, null, 72, null, 74, 76,
      77, null, null, null, null, null, 72, null,
      77, null, 81, 84, null, 86, 84, 81,
      82, null, 79, null, 76, null, 79, null,
      77, 76, 74, 72, 74, 76, 77, 79,
      81, null, 77, null, 72, null, null, null,
    ],
    bass: [41, 43, 45, 36, 41, 46, 43, 41],
  },
  // SPORTS: fast and exciting
  game: {
    tempo: 165, wave: 'sawtooth', drums: 'drive',
    lead: [
      81, null, 81, 79, 81, null, 84, null,
      83, null, 79, null, 76, null, 79, null,
      81, null, 81, 79, 81, null, 88, null,
      86, null, 84, null, 83, null, 79, null,
      77, null, 77, 76, 77, null, 81, null,
      79, null, 76, null, 72, null, 76, null,
      74, 76, 77, 79, 81, 83, 84, 86,
      88, null, null, null, 76, null, null, null,
    ],
    bass: [45, 43, 45, 43, 41, 36, 38, 40],
  },
  // 2-PLAYER games: a happy party song
  party: {
    tempo: 160, wave: 'square', drums: 'drive',
    lead: [
      79, null, 83, null, 86, null, 83, null,
      84, null, 88, null, 86, 84, 83, null,
      81, null, 84, null, 88, null, 84, null,
      86, null, 83, 79, 81, null, null, null,
      79, 81, 83, null, 79, null, 86, null,
      88, 86, 84, null, 81, null, 84, null,
      83, null, 81, null, 79, null, 74, null,
      79, null, 83, null, 79, null, null, null,
    ],
    bass: [43, 48, 45, 38, 43, 48, 38, 43],
  },
};
let song = SONGS.island;
let overlay = null; // the menu song plays "on top" while the menu is open
let savedStep = 0;

const freq = (n) => 440 * 2 ** ((n - 69) / 12);

function tone(type, note, time, length, volume) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq(note);
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + length);
  osc.connect(gain).connect(master);
  osc.start(time);
  osc.stop(time + length);
}

function drum(time, filterFreq, length, volume) {
  const src = ac.createBufferSource();
  src.buffer = noise;
  const filter = ac.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + length);
  src.connect(filter).connect(gain).connect(master);
  src.start(time);
  src.stop(time + length);
}

function kick(time) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.frequency.setValueAtTime(140, time);
  osc.frequency.exponentialRampToValueAtTime(40, time + 0.12);
  gain.gain.setValueAtTime(0.9, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);
  osc.connect(gain).connect(master);
  osc.start(time);
  osc.stop(time + 0.15);
}

function playStep(i, time, len) {
  const now = overlay || song;
  const beat = i % 8;
  const bar = Math.floor(i / 8);
  const note = now.lead[i];
  if (note !== null) tone(now.wave, note, time, len * (now.short ? 0.5 : 0.9), now.wave === 'sawtooth' ? 0.15 : 0.25);

  if (now.drums === 'soft') {
    // Gentle: long bass notes, tiny tick sounds
    if (beat === 0 || beat === 4) tone('sine', now.bass[bar], time, len * 3.5, 0.5);
    if (beat % 2 === 0) drum(time, 8000, 0.03, 0.06);
    return;
  }
  tone('triangle', now.bass[bar] + (beat % 2 ? 12 : 0), time, len * 0.8, 0.5);
  if (now.drums === 'drive') {
    if (beat % 2 === 0) kick(time);
    if (beat === 2 || beat === 6) drum(time, 1200, 0.12, 0.55);
    drum(time, 7000, 0.03, 0.18);
  } else if (now.drums === 'shuffle') {
    if (beat === 0 || beat === 4) kick(time);
    if (beat === 2 || beat === 6) drum(time, 2000, 0.08, 0.4);
    if (beat % 2 === 1) drum(time, 8000, 0.05, 0.2);
  } else {
    if (beat === 0 || beat === 4) kick(time);
    if (beat === 2 || beat === 6) drum(time, 1200, 0.12, 0.5);
    drum(time, 7000, 0.03, 0.15);
  }
}

function schedule() {
  const bpm = overlay ? overlay.tempo : tempo;
  const len = 60 / bpm / 2; // eighth notes
  while (nextTime < ac.currentTime + 0.15) {
    playStep(step, nextTime, len);
    nextTime += len;
    step = (step + 1) % 64;
  }
}

// Browsers only allow sound after you press a key, so we start on the first key press.
export function startMusic() {
  if (ac) return;
  ac = new AudioContext();
  master = ac.createGain();
  master.gain.value = muted ? 0 : VOLUME;
  master.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  nextTime = ac.currentTime + 0.05;
  setInterval(schedule, 25);
}

export function toggleMusic() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : VOLUME;
}

export function isMuted() {
  return muted;
}

export function setTempo(bpm) {
  tempo = bpm;
}

// Switch to another song: 'island', 'shop', 'game' or 'party'. (bpm = how fast, optional)
export function playSong(id, bpm) {
  if (SONGS[id] !== song) {
    song = SONGS[id];
    step = 0;
  }
  tempo = bpm || song.tempo;
}

// The calm menu song plays while the menu is open, then the old song comes back
export function setMenuMusic(on) {
  if (on && !overlay) {
    overlay = SONGS.menu;
    savedStep = step;
    step = 0;
  } else if (!on && overlay) {
    overlay = null;
    step = savedStep;
  }
}

// ---------- Sound effects (funny animal noises!) ----------
// One "swoop" sound: the pitch slides from f1 to f2. wobble = how much it wiggles.
function swoop(type, f1, f2, start, length, volume, wobble = 0) {
  const t = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f1, t);
  osc.frequency.exponentialRampToValueAtTime(f2, t + length);
  if (wobble) {
    const lfo = ac.createOscillator();
    const depth = ac.createGain();
    lfo.frequency.value = 18;
    depth.gain.value = wobble;
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + length);
  }
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t + length);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + length);
}

const SOUNDS = {
  woof: () => { swoop('square', 320, 110, 0, 0.13, 0.5); swoop('square', 300, 100, 0.2, 0.13, 0.5); },
  meow: () => { swoop('sine', 450, 950, 0, 0.18, 0.7, 15); swoop('sine', 950, 420, 0.18, 0.35, 0.7, 25); },
  boing: () => swoop('sine', 140, 800, 0, 0.3, 0.8, 40),
  coo: () => { swoop('sine', 320, 260, 0, 0.22, 0.8, 20); swoop('sine', 300, 230, 0.3, 0.3, 0.8, 20); },
  neigh: () => swoop('sawtooth', 1000, 380, 0, 0.7, 0.3, 70),
  nom: () => { for (let i = 0; i < 3; i++) swoop('square', 260, 180, i * 0.14, 0.08, 0.4); },
  grow: () => swoop('triangle', 120, 900, 0, 0.6, 0.6, 10),
  shrink: () => swoop('triangle', 900, 140, 0, 0.5, 0.6, 10),
  // Little game sounds
  step: () => swoop('triangle', 180 + Math.random() * 40, 90, 0, 0.05, 0.12), // a soft pat when you walk
  click: () => swoop('square', 900, 700, 0, 0.03, 0.15), // moving in a menu
  select: () => { swoop('square', 600, 600, 0, 0.05, 0.2); swoop('square', 900, 900, 0.05, 0.08, 0.2); }, // picking something
  blip: () => swoop('sine', 700, 500, 0, 0.05, 0.25), // next page when people talk
  door: () => { swoop('triangle', 300, 200, 0, 0.08, 0.4); swoop('triangle', 220, 150, 0.09, 0.1, 0.4); }, // knock knock, in you go
  pickup: () => [660, 880, 1100, 1320].forEach((f, i) => swoop('square', f, f, i * 0.06, 0.08, 0.2)), // sparkly!
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => swoop('square', f, f, i * 0.11, i === 5 ? 0.5 : 0.12, 0.25)), // ta-da!
};

// Play a sound effect, like playSound('woof')
export function playSound(name) {
  if (!ac || !SOUNDS[name]) return; // no sound until the first key press
  SOUNDS[name]();
}

// iPhones only allow sound after a tap: call this from a tap to wake the sound up
export function unlockAudio() {
  if (ac && ac.state === 'suspended') ac.resume();
}

// PAUSE: stop all sound, then carry on later
export function pauseMusic(on) {
  if (!ac) return;
  if (on && ac.state === 'running') ac.suspend();
  else if (!on && ac.state === 'suspended') ac.resume();
}
