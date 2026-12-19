// Diagramme d'accord de guitare (5 cases), cordes de la grave (gauche) à l'aiguë (droite).
import { s, NOTE_COLORS, INK } from '../dom.js';
import { noteLabel } from '../theory.js';

export function renderChordDiagram(fing, chord, N = 'fr') {
  const SX = 26, X0 = 30, Y0 = 40, FH = 28, ROWS = 5;
  const W = X0 * 2 + SX * 5, H = Y0 + FH * ROWS + 26;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'cdiag', role: 'img', 'aria-label': 'Doigté à la guitare' });
  const xOf = (str) => X0 + str * SX;
  const base = fing.base;

  for (let f = 0; f <= ROWS; f++) {
    svg.append(s('line', { x1: X0, x2: X0 + 5 * SX, y1: Y0 + f * FH, y2: Y0 + f * FH, class: f === 0 && base === 1 ? 'cd-nut' : 'cd-fret' }));
  }
  for (let st = 0; st < 6; st++) svg.append(s('line', { x1: xOf(st), x2: xOf(st), y1: Y0, y2: Y0 + ROWS * FH, class: 'cd-string', 'stroke-width': 2.2 - st * 0.25 }));
  if (base > 1) svg.append(s('text', { x: X0 - 12, y: Y0 + FH / 2 + 5, 'text-anchor': 'middle', class: 'cd-base' }, String(base)));

  if (fing.barre) {
    const y = Y0 + (fing.barre.fret - base + 0.5) * FH;
    svg.append(s('rect', { x: xOf(fing.barre.from) - 10, y: y - 10, width: xOf(fing.barre.to) - xOf(fing.barre.from) + 20, height: 20, rx: 10, class: 'cd-barre' }));
  }

  const byPc = new Map(chord.notes.map((n) => [n.pc, n]));
  fing.frets.forEach((f, st) => {
    const x = xOf(st);
    if (f == null) { svg.append(s('text', { x, y: Y0 - 12, 'text-anchor': 'middle', class: 'cd-mute' }, '×')); return; }
    const info = fing.notes[st];
    const note = byPc.get(info.pc);
    const color = note ? NOTE_COLORS[note.letter] : '#fff';
    if (f === 0) {
      svg.append(s('circle', { cx: x, cy: Y0 - 16, r: 8, class: 'cd-open' + (info.root ? ' root' : ''), stroke: color }));
      return;
    }
    const y = Y0 + (f - base + 0.5) * FH;
    svg.append(s('circle', { cx: x, cy: y, r: 11, fill: color, class: 'cd-dot' + (info.root ? ' root' : '') }));
    if (note) svg.append(s('text', { x, y: y + 3.5, 'text-anchor': 'middle', class: 'cd-lbl', fill: INK }, noteLabel(note, N)));
  });
  // Noms des notes sous les cordes à vide
  fing.frets.forEach((f, st) => {
    if (f == null) return;
    const note = byPc.get(fing.notes[st].pc);
    if (note) svg.append(s('text', { x: xOf(st), y: H - 6, 'text-anchor': 'middle', class: 'cd-foot' }, noteLabel(note, N)));
  });
  return svg;
}
