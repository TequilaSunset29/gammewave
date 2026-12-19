// Portée en SVG (clé de sol ou de fa), têtes de notes colorées, altérations dessinées.
import { s, NOTE_COLORS, INK } from '../dom.js';
import { noteLabel, degreeText } from '../theory.js';

// Clés dessinées dans un repère où l'interligne vaut 10 et la 1re ligne (en haut) est à y = 0.
const TREBLE = 'M17.5 31C13 31.5 12 25.5 16.5 24C22.5 22 27.5 28 24 33.5C20.5 39.5 9 39 8 30.5C7 22 15 15.5 20 8.5C24 2.5 24.5-8 21-12C17-15.5 12.5-8.5 14-2L20.5 49C21.5 55.5 15.5 58.5 12.5 55C10.5 52 13.5 48.5 17 50.5';
const BASS = 'M9 11C7 2 22-2 25 9C28 22 17 33 4 40';

// Position (degré diatonique absolu) des altérations de l'armure en clé de sol, par lettre.
const SHARP_STEPS = { 3: 38, 0: 35, 4: 39, 1: 36, 5: 33, 2: 37, 6: 34 };
const FLAT_STEPS = { 6: 34, 2: 37, 5: 33, 1: 36, 4: 32, 0: 35, 3: 31 };

export function accidental(acc, x, y, cls = 'acc') {
  const g = s('g', { class: cls, transform: `translate(${x},${y})` });
  if (acc === 1) {
    g.append(
      s('line', { x1: -2.8, y1: -12, x2: -2.8, y2: 11 }), s('line', { x1: 2.8, y1: -11, x2: 2.8, y2: 12 }),
      s('line', { x1: -6, y1: -2, x2: 6, y2: -5.5, class: 'thick' }), s('line', { x1: -6, y1: 5.5, x2: 6, y2: 2, class: 'thick' }),
    );
  } else if (acc === -1 || acc === -2) {
    const offs = acc === -2 ? [-4.5, 3.5] : [0];
    for (const o of offs) {
      g.append(s('line', { x1: o - 3.5, y1: -17, x2: o - 3.5, y2: 5 }));
      g.append(s('path', { d: `M${o - 3.5} 5C${o + 1} 2.5 ${o + 7} -2.5 ${o + 4.5} -5.5C${o + 2} -8 ${o - 1.5} -4.5 ${o - 3.5} -2`, class: 'bowl' }));
    }
  } else if (acc === 2) {
    g.append(s('line', { x1: -4, y1: -4, x2: 4, y2: 4, class: 'thick' }), s('line', { x1: -4, y1: 4, x2: 4, y2: -4, class: 'thick' }));
  } else if (acc === 0) {
    g.append(
      s('line', { x1: -3, y1: -12, x2: -3, y2: 6 }), s('line', { x1: 3, y1: -6, x2: 3, y2: 12 }),
      s('line', { x1: -3, y1: -2, x2: 3, y2: -4, class: 'thick' }), s('line', { x1: -3, y1: 6, x2: 3, y2: 4, class: 'thick' }),
    );
  }
  return g;
}

export function renderStaff({
  notes = [], clef = 'treble', notation = 'fr', showNames = true, showDegrees = false,
  keySig = null, onNote = null, slots = null, nameOf = null,
} = {}) {
  const B = clef === 'bass' ? 18 : 30; // degré de la ligne du bas (Sol2 / Mi4)
  const HS = 6;
  const real = notes.filter((n) => n && n.mark !== 'question' && n.step != null);
  const maxStep = Math.max(B + 8, ...real.map((n) => n.step));
  const minStep = Math.min(B, ...real.map((n) => n.step));
  const hasMarks = notes.some((n) => n && ['down', 'up', 'added'].includes(n.mark));
  const top = 20 + (hasMarks ? 14 : 0) + (maxStep - (B + 8)) * HS;
  const baseY = top + 48;
  const yOf = (st) => baseY - (st - B) * HS;
  const lowY = yOf(minStep);
  const namesY = Math.max(baseY, lowY) + 30;
  const degY = namesY + (showNames ? 20 : 0);
  const H = (showDegrees ? degY : showNames ? namesY : Math.max(baseY, lowY) + 4) + 12;
  const sigCount = keySig ? keySig.count : 0;
  const x0 = 44 + (sigCount ? sigCount * 11 + 8 : 0);
  const nSlots = slots ?? notes.length;
  const DX = nSlots > 9 ? 30 : 34;
  const W = x0 + nSlots * DX + 6;

  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'staff', role: 'group', 'aria-label': 'Portée' });
  for (let i = 0; i < 5; i++) svg.append(s('line', { x1: 4, x2: W - 4, y1: top + i * 12, y2: top + i * 12, class: 'staff-line' }));
  if (clef === 'bass') {
    const g = s('g', { transform: `translate(6,${top}) scale(1.2)`, class: 'clef' });
    g.append(s('path', { d: BASS, class: 'clef-stroke' }), s('circle', { cx: 8.5, cy: 11, r: 3.8, class: 'clef-fill' }),
      s('circle', { cx: 31, cy: 5, r: 2.2, class: 'clef-fill' }), s('circle', { cx: 31, cy: 15, r: 2.2, class: 'clef-fill' }));
    svg.append(g);
  } else {
    svg.append(s('g', { transform: `translate(6,${top}) scale(1.2)`, class: 'clef' }, s('path', { d: TREBLE, class: 'clef-stroke' })));
  }

  const sigAcc = new Map();
  if (keySig && keySig.count) {
    keySig.letters.forEach((letter, i) => {
      const st = (keySig.type > 0 ? SHARP_STEPS : FLAT_STEPS)[letter] - (clef === 'bass' ? 14 : 0);
      svg.append(accidental(keySig.type, 52 + i * 11, yOf(st), 'acc sig'));
      sigAcc.set(letter, keySig.type);
    });
  }

  const cols = [];
  notes.forEach((n, i) => {
    if (!n) return;
    const slot = n.slot ?? i;
    const x = x0 + slot * DX + DX / 2 + 4;
    const col = s('g', { class: 'note-col' + (n.mark ? ' m-' + n.mark : ''), 'data-idx': i });
    if (n.mark === 'question') {
      const y = yOf(B + 4);
      col.append(s('circle', { cx: x, cy: y, r: 13, class: 'q-bubble' }), s('text', { x, y: y + 5, 'text-anchor': 'middle', class: 'q-text' }, '?'));
      if (showNames) col.append(s('text', { x, y: namesY, 'text-anchor': 'middle', class: 'staff-name q' }, '?'));
    } else {
      const y = yOf(n.step);
      // lignes supplémentaires
      for (let st = B - 2; st >= n.step; st -= 2) col.append(s('line', { x1: x - 13, x2: x + 13, y1: yOf(st), y2: yOf(st), class: 'ledger' }));
      for (let st = B + 10; st <= n.step; st += 2) col.append(s('line', { x1: x - 13, x2: x + 13, y1: yOf(st), y2: yOf(st), class: 'ledger' }));
      const shown = keySig ? (sigAcc.get(n.letter) ?? 0) !== n.acc : n.acc !== 0;
      if (shown) col.append(accidental(n.acc, x - 17, y, 'acc' + (n.mark === 'ghost' ? ' ghost' : '')));
      col.append(s('ellipse', {
        cx: x, cy: y, rx: 7.6, ry: 5.6, transform: `rotate(-20 ${x} ${y})`, class: 'head',
        fill: n.mark === 'ghost' ? 'none' : NOTE_COLORS[n.letter], stroke: n.mark === 'ghost' ? NOTE_COLORS[n.letter] : INK,
      }));
      if (['down', 'up', 'added'].includes(n.mark)) {
        const my = Math.min(y - 20, top - 10);
        col.append(s('text', { x, y: my, 'text-anchor': 'middle', class: 'mark-t' }, { down: '↓', up: '↑', added: '+' }[n.mark]));
      }
      if (showNames) {
        const label = nameOf ? nameOf(n) : noteLabel(n, notation);
        col.append(s('text', { x, y: namesY, 'text-anchor': 'middle', class: 'staff-name', fill: NOTE_COLORS[n.letter] }, label));
      }
      if (showDegrees && n.degree) col.append(s('text', { x, y: degY, 'text-anchor': 'middle', class: 'staff-deg' }, degreeText(n.degree)));
    }
    col.append(s('rect', { x: x - DX / 2, y: 0, width: DX, height: H, fill: 'transparent', class: 'hit' }));
    svg.append(col);
    cols[i] = col;
  });

  if (onNote) {
    svg.classList.add('interactive');
    svg.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.note-col');
      if (!c) return;
      e.preventDefault();
      onNote(Number(c.dataset.idx), c);
    });
  }

  return {
    el: svg,
    cols,
    light(i, ms = 380) {
      const c = cols[i];
      if (!c) return;
      c.classList.add('lit');
      setTimeout(() => c.classList.remove('lit'), ms);
    },
    mark(i, cls) {
      cols[i]?.classList.add(cls);
    },
  };
}
