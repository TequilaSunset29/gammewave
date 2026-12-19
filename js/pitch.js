// Écoute au micro, entièrement sur le téléphone : détection de hauteur par l'algorithme YIN.
import { audioCtx } from './audio.js';
import { freqToMidi } from './theory.js';

export function yin(buf, sampleRate, threshold = 0.15) {
  const W = Math.floor(buf.length / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / 1400));
  const maxTau = Math.min(W - 1, Math.floor(sampleRate / 65));
  const d = new Float32Array(maxTau + 2);
  for (let tau = 1; tau <= maxTau + 1; tau++) {
    let sum = 0;
    for (let i = 0; i < W; i++) {
      const x = buf[i] - buf[i + tau];
      sum += x * x;
    }
    d[tau] = sum;
  }
  d[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxTau + 1; tau++) {
    running += d[tau];
    d[tau] = running ? (d[tau] * tau) / running : 1;
  }
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (d[t] < threshold) {
      while (t + 1 <= maxTau && d[t + 1] < d[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;
  const a = d[tau - 1], b = d[tau], c = d[tau + 1];
  const den = a - 2 * b + c;
  const better = den ? tau + (a - c) / (2 * den) : tau;
  return { freq: sampleRate / better, clarity: 1 - b };
}

export class PitchListener {
  constructor() {
    this.running = false;
  }

  async start(onPitch) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('micro-indisponible');
    const c = audioCtx();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    this.source = c.createMediaStreamSource(this.stream);
    this.analyser = c.createAnalyser();
    this.analyser.fftSize = 2048;
    this.sink = c.createGain();
    this.sink.gain.value = 0;
    this.source.connect(this.analyser);
    this.analyser.connect(this.sink).connect(c.destination);
    this.buf = new Float32Array(this.analyser.fftSize);
    this.running = true;
    let frame = 0;
    const loop = () => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      if (frame++ % 2) return; // ~30 analyses par seconde
      this.analyser.getFloatTimeDomainData(this.buf);
      let rms = 0;
      for (let i = 0; i < this.buf.length; i++) rms += this.buf[i] * this.buf[i];
      rms = Math.sqrt(rms / this.buf.length);
      const r = rms > 0.008 ? yin(this.buf, c.sampleRate) : null;
      if (r && r.freq > 60 && r.freq < 1400) {
        const m = freqToMidi(r.freq);
        const midi = Math.round(m);
        onPitch({ freq: r.freq, midi, cents: Math.round((m - midi) * 100), clarity: r.clarity, rms });
      } else {
        onPitch({ rms, midi: null });
      }
    };
    loop();
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    try { this.source?.disconnect(); this.analyser?.disconnect(); this.sink?.disconnect(); } catch { /* rien */ }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
}

// Stabilise : une note n'est validée qu'après plusieurs analyses identiques.
export class NoteStabilizer {
  constructor(frames = 4) {
    this.frames = frames;
    this.last = null;
    this.count = 0;
    this.emitted = null;
  }

  push(midi) {
    if (midi == null) {
      this.count = 0;
      this.last = null;
      this.emitted = null;
      return null;
    }
    if (midi === this.last) this.count++;
    else { this.last = midi; this.count = 1; }
    if (this.count >= this.frames && this.emitted !== midi) {
      this.emitted = midi;
      return midi;
    }
    return null;
  }
}
