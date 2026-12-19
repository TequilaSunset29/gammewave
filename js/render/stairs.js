// L'escalier de la gamme : une marche par note, hauteur = demi-tons depuis la tonique.
import { s, NOTE_COLORS } from '../dom.js';
import { stepText } from '../theory.js';

export function renderStairs({ notes = [], marks = new Map(), onStep = null } = {}) {
  const n = notes.length;
  const BW = n > 9 ? 30 : 38, gap = 6, P = 4, unit = 8.5, base = 14;
  const span = n ? notes[n - 1].midi - notes[0].midi : 12;
  const H = base + span * unit + 34;
  const W = P * 2 + n * BW;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'stairs', role: 'img', 'aria-label': 'Escalier des tons et demi-tons' });
  const bars = [];
  notes.forEach((note, i) => {
    const h = base + (note.midi - notes[0].midi) * unit;
    const x = P + i * BW + gap / 2;
    const y = H - 2 - h;
    const r = s('rect', {
      x, y, width: BW - gap, height: h, rx: 6, fill: NOTE_COLORS[note.letter],
      class: 'stair' + (marks.get(i) ? ' ' + marks.get(i) : ''), 'data-idx': i,
    });
    svg.append(r);
    bars.push(r);
    if (i > 0) {
      const semis = note.midi - notes[i - 1].midi;
      const t = stepText(semis);
      svg.append(s('text', { x: x + (BW - gap) / 2, y: y - 7, 'text-anchor': 'middle', class: 'stair-t s' + Math.min(semis, 3) }, t));
    }
  });
  if (onStep) {
    svg.classList.add('interactive');
    svg.addEventListener('pointerdown', (e) => {
      const r = e.target.closest('[data-idx]');
      if (r) onStep(Number(r.dataset.idx));
    });
  }
  return {
    el: svg,
    light(i, ms = 380) {
      const b = bars[i];
      if (!b) return;
      b.classList.add('lit');
      setTimeout(() => b.classList.remove('lit'), ms);
    },
  };
}
