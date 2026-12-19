// Clavier de piano en SVG, centré sur la gamme affichée.
import { s, NOTE_COLORS, INK } from '../dom.js';
import { noteLabel, degreeText, mod } from '../theory.js';

const BLACK = new Set([1, 3, 6, 8, 10]);
export const isBlack = (midi) => BLACK.has(mod(midi, 12));

export function pill(x, y, text, color, { tonic = false, ghost = false, mark = null, degree = null, degreeY = -26, markY = -48, dark = true } = {}) {
  const w = Math.max(28, [...text].length * 8.4 + 10);
  const g = s('g', { class: 'pill' + (ghost ? ' ghost' : '') + (tonic ? ' tonic' : ''), transform: `translate(${x},${y})` });
  g.append(s('rect', {
    x: -w / 2, y: -12, width: w, height: 24, rx: 12,
    fill: ghost ? 'rgba(20,12,40,.55)' : color,
    stroke: ghost ? color : tonic ? '#ffffff' : INK,
    'stroke-width': tonic ? 3 : 1,
    'stroke-dasharray': ghost ? '4 3' : null,
  }));
  g.append(s('text', { x: 0, y: 4.5, 'text-anchor': 'middle', class: 'pill-t', fill: ghost ? color : INK }, text));
  if (degree) g.append(s('text', { x: 0, y: degreeY, 'text-anchor': 'middle', class: 'deg-t ' + (dark ? 'on-light' : 'on-dark') }, degree));
  if (mark) g.append(s('text', { x: 0, y: markY, 'text-anchor': 'middle', class: 'mark-t' }, { down: '↓', up: '↑', added: '+', same: '=' }[mark] || ''));
  return g;
}

export function renderKeyboard({
  notes = [], ghosts = [], notation = 'fr', showDegrees = false, onKey = null,
  marks = new Map(), tonicMidi = null, lo = null, hi = null,
} = {}) {
  const mids = [...notes, ...ghosts].map((n) => n.midi);
  lo = lo ?? (mids.length ? Math.min(...mids) : 60);
  hi = hi ?? (mids.length ? Math.max(...mids) : 72);
  while (isBlack(lo)) lo--;
  while (isBlack(hi)) hi++;
  const whites = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);

  const WW = 40, WH = 172, BW = 26, BH = 106, P = 2;
  const width = whites.length * WW + P * 2;
  const svg = s('svg', { viewBox: `0 0 ${width} ${WH + P * 2}`, class: 'kbd', role: 'group', 'aria-label': 'Clavier de piano' });
  const xOf = new Map(whites.map((m, i) => [m, P + i * WW]));
  const byMidi = new Map(notes.map((n) => [n.midi, n]));
  const keys = new Map();
  const gW = s('g'), gB = s('g'), gL = s('g', { class: 'kbd-labels' });

  const keyStyle = (n) => (n ? `--kc:${NOTE_COLORS[n.letter]}` : null);
  for (const m of whites) {
    const n = byMidi.get(m);
    const r = s('rect', { x: xOf.get(m) + 1, y: P, width: WW - 2, height: WH, rx: 6, class: 'key white' + (n ? ' in' : ''), 'data-midi': m, style: keyStyle(n) });
    gW.append(r);
    keys.set(m, r);
  }
  for (let m = lo; m <= hi; m++) {
    if (!isBlack(m)) continue;
    const n = byMidi.get(m);
    const x = xOf.get(m - 1) + WW - BW / 2;
    const r = s('rect', { x, y: P, width: BW, height: BH, rx: 4, class: 'key black' + (n ? ' in' : ''), 'data-midi': m, style: keyStyle(n) });
    gB.append(r);
    keys.set(m, r);
  }

  const centerX = (m) => (isBlack(m) ? xOf.get(m - 1) + WW : xOf.get(m) + WW / 2);
  const labelY = (m) => (isBlack(m) ? BH - 24 : WH - 22);
  for (const g of ghosts) {
    if (byMidi.has(g.midi) || !keys.has(g.midi)) continue;
    gL.append(pill(centerX(g.midi), labelY(g.midi), noteLabel(g, notation), NOTE_COLORS[g.letter], { ghost: true }));
  }
  for (const n of notes) {
    if (!keys.has(n.midi)) continue;
    const black = isBlack(n.midi);
    gL.append(pill(centerX(n.midi), labelY(n.midi), noteLabel(n, notation), NOTE_COLORS[n.letter], {
      tonic: tonicMidi != null ? n.midi === tonicMidi : n.idx === 0,
      degree: showDegrees ? degreeText(n.degree) : null,
      mark: marks.get(n.midi) || null,
      dark: !black,
      degreeY: -26,
      markY: black ? -50 : -54,
    }));
  }
  svg.append(gW, gB, gL);

  if (onKey) {
    svg.classList.add('interactive');
    svg.addEventListener('pointerdown', (e) => {
      const k = e.target.closest('[data-midi]');
      if (!k) return;
      e.preventDefault();
      onKey(Number(k.dataset.midi), k);
    });
  }

  const api = {
    el: svg,
    keys,
    light(midi, ms = 380) {
      const k = keys.get(midi);
      if (!k) return;
      k.classList.add('lit');
      setTimeout(() => k.classList.remove('lit'), ms);
    },
    flash(midi, cls, ms = 600) {
      const k = keys.get(midi);
      if (!k) return;
      k.classList.add(cls);
      setTimeout(() => k.classList.remove(cls), ms);
    },
  };
  return api;
}
