// Tests de la détection de hauteur (micro) sur des sons synthétiques : node tests/pitch.test.mjs
import assert from 'node:assert/strict';
import { yin } from '../js/pitch.js';
import { midiToFreq, freqToMidi } from '../js/theory.js';

const SR = 48000;
const N = 2048;
let passed = 0;

function sine(f, { harmonics = [1], noise = 0 } = {}) {
  const b = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let v = 0;
    harmonics.forEach((a, k) => { v += a * Math.sin((2 * Math.PI * f * (k + 1) * i) / SR); });
    b[i] = v * 0.3 + (Math.random() * 2 - 1) * noise;
  }
  return b;
}

// Corde pincée (Karplus-Strong), riche en harmoniques comme une vraie guitare.
function pluck(f) {
  const P = Math.round(SR / f);
  const ring = Float32Array.from({ length: P }, () => Math.random() * 2 - 1);
  const out = new Float32Array(N + 4000);
  for (let i = 0; i < out.length; i++) {
    const a = ring[i % P], b = ring[(i + 1) % P];
    out[i] = a;
    ring[i % P] = 0.996 * 0.5 * (a + b);
  }
  return { buf: out.slice(3000, 3000 + N), f: SR / (P + 0.5) };
}

function check(name, buf, expectedMidi) {
  const r = yin(buf, SR);
  assert.ok(r, `${name} : aucune hauteur détectée`);
  const m = freqToMidi(r.freq);
  assert.equal(Math.round(m), expectedMidi, `${name} : ${r.freq.toFixed(1)} Hz`);
  passed++;
}

// Cordes à vide de la guitare et notes de piano
for (const midi of [40, 45, 50, 55, 59, 64]) check(`sinus ${midi}`, sine(midiToFreq(midi), { harmonics: [1, 0.6, 0.4, 0.2] }), midi);
for (const midi of [60, 67, 72, 81, 88]) check(`piano ${midi}`, sine(midiToFreq(midi), { harmonics: [1, 0.5, 0.25], noise: 0.02 }), midi);
for (const midi of [40, 47, 52, 57, 64, 69]) {
  const { buf, f } = pluck(midiToFreq(midi));
  check(`corde ${midi}`, buf, Math.round(freqToMidi(f)));
}

// Silence et bruit : pas de note inventée
const silence = new Float32Array(N);
assert.equal(yin(silence, SR)?.freq ?? null, null);
passed++;

console.log(`${passed} tests de hauteur réussis`);
