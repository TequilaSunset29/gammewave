// L'arbre vivant : l'accord en cours au centre, les prochains possibles en éventail.
import { s } from '../dom.js';
import { FN, chordLabel } from '../progressions.js';

const W = 360, H = 318, CX = 180, CY = 182, R = 50, DIST = 124, RO = 31;
const SPAN = [0, 0, 84, 116, 138, 150];

function fontFor(text, r) {
  const n = [...text].length;
  const base = r >= 40 ? 21 : r >= 28 ? 15 : 11;
  return n <= 3 ? base : n <= 5 ? base * 0.85 : n <= 7 ? base * 0.72 : base * 0.6;
}

function node(c, r, N, cls) {
  const g = s('g', { class: 'ct-node ' + cls, style: { '--fc': FN[c.fn].color } });
  g.append(s('circle', { r, class: 'ct-disc' }));
  const name = chordLabel(c, N);
  g.append(s('text', { y: r >= 40 ? -2 : -1, 'text-anchor': 'middle', class: 'ct-name', 'font-size': fontFor(name, r) }, name));
  g.append(s('text', { y: r >= 40 ? 19 : 13, 'text-anchor': 'middle', class: 'ct-num', 'font-size': r >= 40 ? 13 : 10 }, c.label));
  return g;
}

export function renderChordTree({ current, previous = null, options = [], selected = null, hint = null, N = 'fr', onPick, onCenter }) {
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ctree', role: 'group', 'aria-label': 'Arbre des accords' });
  const gLinks = s('g', { class: 'ct-links' });
  const gNodes = s('g');
  svg.append(gLinks, gNodes);

  if (previous) {
    const py = H - 24;
    gLinks.append(s('line', { x1: CX, y1: py - 18, x2: CX, y2: CY + R, class: 'ct-link ct-past' }));
    const p = node(previous, 18, N, 'ct-prev');
    p.setAttribute('transform', `translate(${CX},${py})`);
    gNodes.append(p);
  }

  const n = options.length;
  const span = SPAN[Math.min(n, 5)];
  const pos = new Map();
  options.forEach((o, i) => {
    const deg = n === 1 ? -90 : -90 - span / 2 + (span * i) / (n - 1);
    const a = (deg * Math.PI) / 180;
    const x = CX + DIST * Math.cos(a), y = CY + DIST * Math.sin(a);
    pos.set(o.chord.id, { x, y });
    const sel = selected === o.chord.id;
    // Trait courbe du centre vers le choix
    const x1 = CX + R * Math.cos(a), y1 = CY + R * Math.sin(a);
    const x2 = x - (RO + 2) * Math.cos(a), y2 = y - (RO + 2) * Math.sin(a);
    const mx = (x1 + x2) / 2 - 12 * Math.sin(a) * (i % 2 ? 1 : -1), my = (y1 + y2) / 2 + 12 * Math.cos(a) * (i % 2 ? 1 : -1);
    gLinks.append(s('path', {
      d: `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
      class: 'ct-link w' + o.weight + (sel ? ' sel' : '') + (hint === o.chord.id ? ' hint' : ''),
      style: { '--fc': FN[o.chord.fn].color },
      'stroke-width': 1.5 + o.weight * 2.2,
    }));
    const g = s('g', {
      class: 'ct-opt' + (sel ? ' sel' : '') + (hint === o.chord.id ? ' hint' : ''),
      style: { transform: `translate(${x}px, ${y}px)` },
      role: 'button', tabindex: 0, 'aria-label': `${chordLabel(o.chord, N)} (${o.chord.label})`,
      'data-id': o.chord.id,
    });
    const inner = node(o.chord, sel ? RO + 4 : RO, N, 'ct-pop');
    inner.style.animationDelay = (0.05 + i * 0.06) + 's';
    if (sel) inner.append(s('text', { x: RO - 2, y: -RO + 4, class: 'ct-check', 'text-anchor': 'middle' }, '✓'));
    g.append(inner);
    g.addEventListener('click', () => onPick && onPick(o));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick && onPick(o); } });
    gNodes.append(g);
  });

  const center = node(current, R, N, 'ct-center');
  center.setAttribute('transform', `translate(${CX},${CY})`);
  center.setAttribute('role', 'button');
  center.setAttribute('aria-label', `Rejouer ${chordLabel(current, N)}`);
  center.addEventListener('click', () => onCenter && onCenter());
  gNodes.append(center);

  return {
    el: svg,
    // Fait glisser le cercle choisi vers le centre, puis appelle done().
    slide(id, done) {
      const g = gNodes.querySelector(`.ct-opt[data-id="${CSS.escape(id)}"]`);
      if (!g) { done(); return; }
      svg.classList.add('leaving');
      g.classList.add('going');
      g.style.transform = `translate(${CX}px, ${CY}px) scale(1.5)`;
      setTimeout(done, 330);
    },
    pos,
  };
}
