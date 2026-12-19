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

// ---------- Cercle expert : armures, enharmonies, 3 anneaux (majeures, mineures, diminués) et étiquettes ----------

const X = 180;
const XR = { out: 178, maj: 147, min: 106, dim: 72, center: 40 };

function xSector(i, rIn, rOut) {
  const a0 = ((-105 + i * 30) * Math.PI) / 180;
  const a1 = a0 + (30 * Math.PI) / 180;
  const p = (r, a) => `${(X + r * Math.cos(a)).toFixed(2)} ${(X + r * Math.sin(a)).toFixed(2)}`;
  return `M${p(rOut, a0)} A${rOut} ${rOut} 0 0 1 ${p(rOut, a1)} L${p(rIn, a1)} A${rIn} ${rIn} 0 0 0 ${p(rIn, a0)} Z`;
}
const xAt = (i, r) => {
  const a = ((-90 + i * 30) * Math.PI) / 180;
  return { x: X + r * Math.cos(a), y: X + r * Math.sin(a) };
};

// cells : { maj: [12 × { main, alt }], min: [...], dim: [...] } ; out : [12 × { top, bottom }]
// tags : Map('maj:3' → texte) ; focus : Set de cases mises en avant (les autres s'estompent).
export function renderExpertCircle({ cells, out, tags = new Map(), focus = null, selected = 0, ring = 'maj', center, onSelect = null }) {
  const svg = s('svg', { viewBox: '0 0 360 360', class: 'circle5 circlex', role: 'group', 'aria-label': 'Cercle des quintes expert' });
  const rings = [['maj', XR.min, XR.maj, 82], ['min', XR.dim, XR.min, 72], ['dim', XR.center + 4, XR.dim, 62]];
  for (let i = 0; i < 12; i++) {
    const hue = (330 + i * 30) % 360;
    svg.append(s('path', { d: xSector(i, XR.maj + 2, XR.out), class: 'x-out' + (i === selected ? ' sel' : '') }));
    for (const [rg, rIn, rOut, light] of rings) {
      const key = `${rg}:${i}`;
      const cls = ['sector', 'x-' + rg];
      if (focus) cls.push(focus.has(key) ? 'focus' : 'dim');
      else if (i === selected) cls.push('sel');
      if (i === selected && rg === ring) cls.push('sel-ring');
      svg.append(s('path', { d: xSector(i, rIn, rOut), fill: `hsl(${hue} ${rg === 'dim' ? 55 : 85}% ${light}%)`, class: cls.join(' '), 'data-i': i, 'data-ring': rg }));
    }
  }
  for (let i = 0; i < 12; i++) {
    const o = out[i];
    if (o) {
      const p = xAt(i, 163);
      svg.append(s('text', { x: p.x, y: p.y - 1.5, 'text-anchor': 'middle', class: 'x-sig' }, o.top));
      if (o.bottom) svg.append(s('text', { x: p.x, y: p.y + 9, 'text-anchor': 'middle', class: 'x-new' }, o.bottom));
    }
    // Textes empilés verticalement au centre de la case : lisible quel que soit l'angle.
    const place = (rg, rMid, sizes) => {
      const c = cells[rg][i];
      const tag = tags.get(`${rg}:${i}`);
      const lines = [[c.main, 'x-main x-main-' + rg, sizes[0]]];
      if (c.alt) lines.push([c.alt, 'x-altn', sizes[1]]);
      if (tag) lines.push([tag, 'x-tag', sizes[1] + 0.5]);
      const total = lines.reduce((sum, l) => sum + l[2], 0);
      const p = xAt(i, rMid);
      let y = p.y - total / 2;
      for (const [txt, cls, hgt] of lines) {
        y += hgt;
        svg.append(s('text', { x: p.x, y: y - 2, 'text-anchor': 'middle', class: cls, fill: cls.startsWith('x-main') || cls === 'x-altn' ? INK : null }, txt));
      }
    };
    place('maj', (XR.min + XR.maj) / 2, [13, 9]);
    place('min', (XR.dim + XR.min) / 2, [11, 8.5]);
    place('dim', (XR.center + 4 + XR.dim) / 2, [10, 8]);
  }
  svg.append(s('circle', { cx: X, cy: X, r: XR.center, class: 'c-center' }));
  svg.append(s('text', { x: X, y: X - 3, 'text-anchor': 'middle', class: 'c-center-t' }, center.title));
  svg.append(s('text', { x: X, y: X + 15, 'text-anchor': 'middle', class: 'c-center-s' }, center.sub));
  if (onSelect) {
    svg.classList.add('interactive');
    svg.addEventListener('pointerdown', (e) => {
      const p = e.target.closest('.sector');
      if (!p) return;
      e.preventDefault();
      onSelect(Number(p.dataset.i), p.dataset.ring === 'dim' ? 'maj' : p.dataset.ring);
    });
  }
  return { el: svg };
}
