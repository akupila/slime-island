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
// 8 bars, 8 notes each.
const LEAD = [
  69, null, 74, null, 77, 76, 74, 72,
  74, null, null, 77, null, 74, 70, null,
  72, null, 77, null, 81, 79, 77, 81,
  79, null, null, 76, null, 72, 76, 79,
  77, 76, 74, null, 69, null, 74, 76,
  77, null, 74, null, 77, 79, 77, 74,
  72, null, 69, null, 72, 74, 72, 69,
  67, null, 72, null, 76, null, 79, null,
];
const BASS = [38, 34, 41, 36, 38, 34, 41, 36]; // one note per bar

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
  const beat = i % 8;
  const bar = Math.floor(i / 8);
  if (LEAD[i] !== null) tone('square', LEAD[i], time, len * 0.9, 0.25);
  tone('triangle', BASS[bar] + (beat % 2 ? 12 : 0), time, len * 0.8, 0.5);
  if (beat === 0 || beat === 4) kick(time);
  if (beat === 2 || beat === 6) drum(time, 1200, 0.12, 0.5);
  drum(time, 7000, 0.03, 0.15);
}

function schedule() {
  const len = 60 / tempo / 2; // eighth notes
  while (nextTime < ac.currentTime + 0.15) {
    playStep(step, nextTime, len);
    nextTime += len;
    step = (step + 1) % LEAD.length;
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
