// Sons fabriqués par le téléphone (aucun fichier audio) : piano additif et guitare Karplus-Strong.
import { midiToFreq } from './theory.js';

let ctx = null;
let master = null;
let volume = 0.8;
const cache = new Map();
const voices = new Set();
let timers = [];

export function setVolume(v) {
  volume = v;
  if (master) master.gain.value = v;
}

export function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function pianoBuffer(midi) {
  const sr = ctx.sampleRate;
  const dur = 2.2;
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const f = midiToFreq(midi);
  const partials = [[1, 1, 1], [2, 0.45, 1.7], [3, 0.22, 2.4], [4, 0.12, 3.1], [5, 0.06, 3.8], [6, 0.035, 4.6], [7, 0.02, 5.4]];
  const base = Math.max(0.6, 1.8 - (midi - 60) * 0.035);
  for (const [k, amp, df] of partials) {
    const fk = f * k * Math.sqrt(1 + 0.00035 * k * k);
    if (fk > sr / 2.2) continue;
    const w = 2 * Math.PI * fk / sr;
    const decay = Math.exp(-df / (sr * base));
    // oscillateur par rotation (sans Math.sin à chaque échantillon) : beaucoup plus rapide sur téléphone
    const c = Math.cos(w), sn = Math.sin(w);
    const ph = Math.random() * 0.4;
    let x = Math.sin(ph), y = Math.cos(ph), env = amp;
    for (let i = 0; i < len; i++) {
      d[i] += env * x;
      const nx = x * c + y * sn;
      y = y * c - x * sn;
      x = nx;
      env *= decay;
    }
  }
  const att = Math.floor(sr * 0.004);
  for (let i = 0; i < att; i++) d[i] *= i / att;
  // petit « toc » du marteau
  for (let i = 0; i < Math.floor(sr * 0.012); i++) d[i] += (Math.random() * 2 - 1) * 0.05 * (1 - i / (sr * 0.012));
  normalize(d, 0.45);
  fadeOut(d, sr, 0.25);
  return { buf, rate: 1 };
}

function guitarBuffer(midi) {
  const sr = ctx.sampleRate;
  const f = midiToFreq(midi);
  const N = Math.max(2, Math.floor(sr / f - 0.5));
  const f0 = sr / (N + 0.5);
  const len = Math.floor(sr * 2.6);
  const buf = ctx.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const ring = new Float32Array(N);
  let prev = 0, mean = 0;
  for (let i = 0; i < N; i++) {
    prev = prev * 0.55 + (Math.random() * 2 - 1) * 0.45;
    ring[i] = prev;
    mean += prev;
  }
  mean /= N;
  for (let i = 0; i < N; i++) ring[i] -= mean;
  const t60 = Math.min(4, Math.max(1.3, 4 - (midi - 40) * 0.07));
  const loss = Math.pow(0.001, 1 / (t60 * f0));
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const a = ring[idx];
    const b = ring[idx + 1 === N ? 0 : idx + 1];
    out[i] = a;
    ring[idx] = loss * 0.5 * (a + b);
    idx = idx + 1 === N ? 0 : idx + 1;
  }
  normalize(out, 0.5);
  fadeOut(out, sr, 0.2);
  return { buf, rate: f / f0 };
}

function normalize(d, peak) {
  let m = 0;
  for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i]));
  if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= peak / m;
}

function fadeOut(d, sr, sec) {
  const n = Math.floor(sr * sec);
  for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n;
}

function getVoice(midi, instrument) {
  const key = instrument + ':' + midi;
  if (!cache.has(key)) cache.set(key, instrument === 'guitar' ? guitarBuffer(midi) : pianoBuffer(midi));
  return cache.get(key);
}

// Hauteur réellement jouée : la guitare sonne une octave sous la note écrite en clé de sol.
export function soundingMidi(midi, instrument, clef = 'treble') {
  return instrument === 'guitar' && clef !== 'bass' ? midi - 12 : midi;
}

function startVoice(midi, instrument, at, duration, velocity = 0.9) {
  const v = getVoice(midi, instrument);
  const src = ctx.createBufferSource();
  src.buffer = v.buf;
  src.playbackRate.value = v.rate;
  const g = ctx.createGain();
  g.gain.value = velocity;
  src.connect(g).connect(master);
  src.start(at);
  if (duration) {
    g.gain.setValueAtTime(velocity, at + duration);
    g.gain.exponentialRampToValueAtTime(0.001, at + duration + 0.35);
    src.stop(at + duration + 0.4);
  }
  const voice = { src, g };
  voices.add(voice);
  src.onended = () => voices.delete(voice);
  return voice;
}

export function playNote(midi, instrument = 'piano', { duration = 1.2, velocity = 0.9 } = {}) {
  audioCtx();
  return startVoice(midi, instrument, ctx.currentTime + 0.01, duration, velocity);
}

// Accord : notes presque ensemble (plaqué) ou l'une après l'autre (arpège).
export function playChord(midis, instrument = 'piano', { arp = false, step = 0.035, duration = 1.4 } = {}) {
  audioCtx();
  const t0 = ctx.currentTime + 0.02;
  midis.forEach((m, k) => startVoice(m, instrument, t0 + k * (arp ? step : 0.035), duration, midis.length > 1 ? 0.62 : 0.9));
}

export function stopAll() {
  timers.forEach(clearTimeout);
  timers = [];
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const v of voices) {
    try {
      v.g.gain.cancelScheduledValues(now);
      v.g.gain.setTargetAtTime(0, now, 0.03);
      v.src.stop(now + 0.25);
    } catch { /* déjà arrêtée */ }
  }
  voices.clear();
}

// Joue une suite de notes ; chaque élément est un midi, un tableau de midis (accord) ou null (silence).
export function playSequence(items, { instrument = 'piano', interval = 0.42, noteLen, onStep, onEnd } = {}) {
  stopAll();
  audioCtx();
  const groups = items.map((x) => (x == null ? [] : Array.isArray(x) ? x : [x]));
  groups.flat().forEach((m) => getVoice(m, instrument)); // préparer avant de planifier
  const t0 = ctx.currentTime + 0.08;
  const len = noteLen ?? interval * 1.7;
  groups.forEach((g, i) => {
    g.forEach((m) => startVoice(m, instrument, t0 + i * interval, len, g.length > 1 ? 0.6 : 0.9));
    if (onStep) timers.push(setTimeout(() => onStep(i), (0.08 + i * interval) * 1000));
  });
  const total = (0.08 + groups.length * interval) * 1000 + 250;
  timers.push(setTimeout(() => onEnd && onEnd(), total));
  return total;
}

// Petits sons de jeu
export function chime(good = true) {
  audioCtx();
  const t = ctx.currentTime + 0.01;
  const notes = good ? [76, 81, 88] : [52, 51];
  notes.forEach((m, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = good ? 'triangle' : 'sine';
    o.frequency.value = midiToFreq(m);
    g.gain.setValueAtTime(0, t + i * 0.08);
    g.gain.linearRampToValueAtTime(good ? 0.18 : 0.15, t + i * 0.08 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.08 + (good ? 0.35 : 0.25));
    o.connect(g).connect(master);
    o.start(t + i * 0.08);
    o.stop(t + i * 0.08 + 0.4);
  });
}
