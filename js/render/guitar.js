// Manche de guitare en SVG : vertical en portrait (comme un diagramme d'accords), horizontal en paysage.
import { s, NOTE_COLORS, INK } from '../dom.js';
import { noteLabel, degreeText, mod, GUITAR_TUNING } from '../theory.js';

// [dernière case cachée, dernière case affichée] : « low » = cordes à vide + cases 1 à 7.
export const GUITAR_ZONES = { low: [0, 7], high: [4, 12], all: [0, 12] };
export const CAGED_COLORS = { C: '#ff9bd2', A: '#ffe08a', G: '#9ff0b4', E: '#8fe3ff', D: '#c9b2ff' };

export function renderGuitar({
  notes = [], ghosts = [], notation = 'fr', showDegrees = false, onTap = null,
  marks = new Map(), zone = 'low', orientation = 'auto', tonicPc = null,
  caged = null, // { one: position, box } ou { all: [positions] }
} = {}) {
  const vertical = orientation === 'auto' ? window.innerWidth < window.innerHeight : orientation === 'vertical';
  let [f0, f1] = vertical ? GUITAR_ZONES[zone] || GUITAR_ZONES.low : GUITAR_ZONES.all;
  if (caged) {
    if (!vertical || caged.all) [f0, f1] = [0, 15];
    else [f0, f1] = caged.one.lo <= 0 ? [0, Math.max(4, caged.one.hi)] : [caged.one.lo - 1, caged.one.hi];
  }
  const keep = caged?.one ? new Map(caged.box.map((c) => [`${c.str}:${c.fret}`, c])) : null;
  const byPc = new Map(notes.map((n) => [n.pc, n]));
  const ghostByPc = new Map(ghosts.filter((g) => !byPc.has(g.pc)).map((g) => [g.pc, g]));
  const tPc = tonicPc ?? (notes[0] ? notes[0].pc : null);
  const nFrets = f1 - f0;
  const openRow = f0 === 0;

  let W, H, pos, fretLine;
  if (vertical) {
    const SP = 46, FH = caged?.all ? 34 : 40, left = 40, top = openRow ? 48 : 22;
    W = left * 2 + 5 * SP - 8 + (caged?.all ? 40 : 0);
    H = top + nFrets * FH + 18;
    const fy = (f) => (f === 0 ? top - 22 : top + (f - f0 - 0.5) * FH);
    pos = (str, f) => ({ x: left + str * SP, y: fy(f) });
    fretLine = (k) => ({ x1: left - 8, x2: left + 5 * SP + 8, y1: top + k * FH, y2: top + k * FH });
    pos.stringLine = (str) => ({ x1: left + str * SP, x2: left + str * SP, y1: top, y2: top + nFrets * FH });
    pos.fretNum = (f) => ({ x: 14, y: fy(f) + 4 });
    pos.marker = (f, dbl) => dbl
      ? [{ x: left + 1.5 * SP, y: fy(f) }, { x: left + 3.5 * SP, y: fy(f) }]
      : [{ x: left + 2.5 * SP, y: fy(f) }];
  } else {
    const SP = 32, FW = 52, top = caged?.all ? 56 : 22, left = 50;
    W = left + f1 * FW + 14;
    H = top + 22 + 5 * SP + 12;
    const fx = (f) => (f === 0 ? left - 26 : left + (f - 0.5) * FW);
    pos = (str, f) => ({ x: fx(f), y: top + (5 - str) * SP });
    fretLine = (k) => ({ x1: left + k * FW, x2: left + k * FW, y1: top - 8, y2: top + 5 * SP + 8 });
    pos.stringLine = (str) => ({ x1: left, x2: left + f1 * FW, y1: top + (5 - str) * SP, y2: top + (5 - str) * SP });
    pos.fretNum = (f) => ({ x: fx(f), y: H - 4 });
    pos.marker = (f, dbl) => dbl
      ? [{ x: fx(f), y: top + 1.5 * SP }, { x: fx(f), y: top + 3.5 * SP }]
      : [{ x: fx(f), y: top + 2.5 * SP }];
  }

  // Étendue [a, b] de cases sur la longueur du manche (pour les zones CAGED).
  const span = (a, b) => {
    const p0 = pos(0, Math.max(a, f0 === 0 ? 0 : f0 + 1)), p1 = pos(0, b);
    const half = vertical ? (caged?.all ? 17 : 20) : 26;
    return vertical ? [p0.y - half, p1.y + half] : [p0.x - half, p1.x + half];
  };

  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'gtr ' + (vertical ? 'vertical' : 'horizontal'), role: 'group', 'aria-label': 'Manche de guitare' });
  const board = s('g', { class: 'board' });
  // repères de cases
  if (caged?.one && !vertical) {
    const [a, b] = span(caged.one.lo, caged.one.hi);
    board.append(s('rect', { x: a, y: 4, width: b - a, height: H - 22, rx: 10, class: 'caged-zone', fill: CAGED_COLORS[caged.one.id] }));
  }
  if (caged?.all) {
    caged.all.forEach((p, i) => {
      const [a, b] = span(Math.max(0, p.lo), p.hi);
      const lane = i % 3, color = CAGED_COLORS[p.id];
      const r = vertical
        ? { x: W - 42 + lane * 13, y: a + 3, width: 9, height: b - a - 6 }
        : { x: a + 3, y: 5 + lane * 14, width: b - a - 6, height: 9 };
      board.append(s('rect', { ...r, rx: 4.5, fill: color, class: 'caged-bar' }));
      const lx = vertical ? r.x + 4.5 : r.x + r.width / 2, ly = vertical ? r.y + r.height / 2 + 4 : r.y + 8;
      board.append(s('text', { x: lx, y: ly, 'text-anchor': 'middle', class: 'caged-lbl' }, p.id));
    });
  }
  for (const f of [3, 5, 7, 9, 12, 15]) {
    if (f <= f0 || f > f1) continue;
    for (const p of pos.marker(f, f === 12)) board.append(s('circle', { cx: p.x, cy: p.y, r: 5, class: 'fret-dot' }));
  }
  for (let k = 0; k <= nFrets; k++) {
    const l = fretLine(k);
    board.append(s('line', { ...l, class: k === 0 && openRow ? 'nut' : 'fret' }));
  }
  for (let str = 0; str < 6; str++) {
    board.append(s('line', { ...pos.stringLine(str), class: 'string', 'stroke-width': 1 + (5 - str) * 0.45 }));
  }
  for (let f = f0 + 1; f <= f1; f++) {
    const p = pos.fretNum(f);
    board.append(s('text', { x: p.x, y: p.y, 'text-anchor': 'middle', class: 'fret-num' }, String(f)));
  }
  svg.append(board);

  const hits = s('g', { class: 'hits' });
  const dots = s('g', { class: 'dots' });
  const dotEls = [];
  const startF = openRow ? 0 : f0 + 1;
  for (let str = 0; str < 6; str++) {
    for (let f = startF; f <= f1; f++) {
      const midi = GUITAR_TUNING[str] + f;
      const pc = mod(midi, 12);
      const p = pos(str, f);
      hits.append(s('rect', { x: p.x - 21, y: p.y - 18, width: 42, height: 36, fill: 'transparent', 'data-midi': midi, 'data-pc': pc, 'data-str': str, 'data-fret': f }));
      const n = byPc.get(pc);
      const g = ghostByPc.get(pc);
      if (n || g) {
        const note = n || g;
        const cell = keep ? keep.get(`${str}:${f}`) : null;
        const out = keep && n && !cell;
        const el = dot(p, note, notation, {
          ghost: !n, tonic: n && pc === tPc, degree: n && showDegrees && !out ? degreeText(n.degree) : null, mark: n ? marks.get(pc) : null,
          chord: cell?.chord, chordColor: caged?.one ? CAGED_COLORS[caged.one.id] : null,
        });
        if (out) el.classList.add('out');
        el.dataset.pc = pc;
        el.dataset.midi = midi;
        dots.append(el);
        dotEls.push(el);
      }
    }
  }
  svg.append(dots, hits);

  if (onTap) {
    svg.classList.add('interactive');
    svg.addEventListener('pointerdown', (e) => {
      const r = e.target.closest('[data-midi]');
      if (!r) return;
      e.preventDefault();
      onTap({ midi: Number(r.dataset.midi), pc: Number(r.dataset.pc), str: Number(r.dataset.str), fret: Number(r.dataset.fret), el: r });
    });
  }

  return {
    el: svg,
    vertical,
    light(pc, ms = 380) {
      for (const d of dotEls) if (Number(d.dataset.pc) === pc) {
        d.classList.add('lit');
        setTimeout(() => d.classList.remove('lit'), ms);
      }
    },
    addDot(str, f, note, cls = '') {
      const p = pos(str, f);
      const el = dot(p, note, notation, { tonic: note.pc === tPc });
      if (cls) el.classList.add(cls);
      dots.append(el);
      return el;
    },
    flashAt(str, f, cls, ms = 600) {
      const p = pos(str, f);
      const c = s('circle', { cx: p.x, cy: p.y, r: 15, class: 'tap-flash ' + cls });
      dots.append(c);
      setTimeout(() => c.remove(), ms);
    },
  };
}

function dot(p, note, notation, { ghost = false, tonic = false, degree = null, mark = null, chord = false, chordColor = null } = {}) {
  const color = NOTE_COLORS[note.letter];
  const g = s('g', { class: 'gdot' + (ghost ? ' ghost' : '') + (tonic ? ' tonic' : ''), transform: `translate(${p.x},${p.y})` });
  if (chord) g.append(s('circle', { r: 19.5, fill: 'none', stroke: chordColor || '#fff', 'stroke-width': 3, class: 'chord-ring' }));
  g.append(s('circle', {
    r: 15, fill: ghost ? 'rgba(20,12,40,.6)' : color,
    stroke: ghost ? color : tonic ? '#ffffff' : INK, 'stroke-width': tonic ? 3 : 1, 'stroke-dasharray': ghost ? '4 3' : null,
  }));
  const label = noteLabel(note, notation);
  g.append(s('text', { y: 4, 'text-anchor': 'middle', class: 'gdot-t' + ([...label].length > 3 ? ' small' : ''), fill: ghost ? color : INK }, label));
  if (degree) g.append(s('text', { x: 19, y: -10, class: 'deg-t on-dark' }, degree));
  if (mark) g.append(s('text', { x: -19, y: -8, 'text-anchor': 'end', class: 'mark-t' }, { down: '↓', up: '↑', added: '+' }[mark] || ''));
  return g;
}
