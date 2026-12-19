// Cercle des quintes interactif : majeures dehors, mineures relatives dedans.
import { s, INK } from '../dom.js';
import { CIRCLE, tonicLabel } from '../theory.js';

const C = 160, R1 = 156, R2 = 106, R3 = 62;

function sector(i, rIn, rOut) {
  const a0 = ((-105 + i * 30) * Math.PI) / 180;
  const a1 = a0 + (30 * Math.PI) / 180;
  const p = (r, a) => `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`;
  return `M${p(rOut, a0)} A${rOut} ${rOut} 0 0 1 ${p(rOut, a1)} L${p(rIn, a1)} A${rIn} ${rIn} 0 0 0 ${p(rIn, a0)} Z`;
}

function at(i, r) {
  const a = ((-90 + i * 30) * Math.PI) / 180;
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
}

export function renderCircle({ notation = 'fr', selected = 0, ring = 'maj', onSelect = null } = {}) {
  const svg = s('svg', { viewBox: '0 0 320 320', class: 'circle5', role: 'group', 'aria-label': 'Cercle des quintes' });
  const mSuffix = notation === 'fr' ? ' m' : 'm';
  CIRCLE.forEach((c, i) => {
    const hue = (330 + i * 30) % 360;
    const near = Math.min((i - selected + 12) % 12, (selected - i + 12) % 12) === 1;
    const sel = i === selected;
    for (const [rg, rIn, rOut, light] of [['maj', R2, R1, 82], ['min', R3, R2, 72]]) {
      const isSel = sel && rg === ring;
      svg.append(s('path', {
        d: sector(i, rIn, rOut), fill: `hsl(${hue} 85% ${light}%)`,
        class: 'sector' + (sel ? ' sel' : '') + (isSel ? ' sel-ring' : '') + (near ? ' near' : ''),
        'data-i': i, 'data-ring': rg,
      }));
    }
    const pM = at(i, (R1 + R2) / 2), pm = at(i, (R2 + R3) / 2);
    const majTxt = tonicLabel(c.maj, notation), minTxt = tonicLabel(c.min, notation) + mSuffix;
    svg.append(s('text', { x: pM.x, y: pM.y + (c.alt ? -2 : 5), 'text-anchor': 'middle', class: 'c-maj', fill: INK }, majTxt));
    if (c.alt) svg.append(s('text', { x: pM.x, y: pM.y + 13, 'text-anchor': 'middle', class: 'c-alt', fill: INK }, tonicLabel(c.alt.maj, notation)));
    svg.append(s('text', { x: pm.x, y: pm.y + (c.alt ? -1 : 4), 'text-anchor': 'middle', class: 'c-min', fill: INK }, minTxt));
    if (c.alt) svg.append(s('text', { x: pm.x, y: pm.y + 11, 'text-anchor': 'middle', class: 'c-alt', fill: INK }, tonicLabel(c.alt.min, notation) + mSuffix));
  });
  const c = CIRCLE[selected];
  const sig = c.sig === 0 ? 'aucune altération' : `${Math.abs(c.sig)} ${c.sig > 0 ? '♯' : '♭'}`;
  svg.append(s('circle', { cx: C, cy: C, r: R3 - 4, class: 'c-center' }));
  svg.append(s('text', { x: C, y: C - 6, 'text-anchor': 'middle', class: 'c-center-t' }, tonicLabel(ring === 'maj' ? c.maj : c.min, notation) + (ring === 'min' ? mSuffix : '')));
  svg.append(s('text', { x: C, y: C + 14, 'text-anchor': 'middle', class: 'c-center-s' }, sig));
  if (onSelect) {
    svg.classList.add('interactive');
    svg.addEventListener('pointerdown', (e) => {
      const p = e.target.closest('.sector');
      if (!p) return;
      e.preventDefault();
      onSelect(Number(p.dataset.i), p.dataset.ring);
    });
  }
  return { el: svg };
}
