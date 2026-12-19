import { h, s } from '../dom.js';
import { go } from '../ui.js';
import { totalStars } from '../store.js';

const TILES = [
  { path: 'decouvrir', emoji: '🔎', title: 'Découvrir', sub: 'Voir et écouter une gamme', c: 'cyan' },
  { path: 'modes', emoji: '🌈', title: 'Les modes', sub: 'Leurs couleurs et leurs liens', c: 'lav' },
  { path: 'chemins', emoji: '🔀', title: 'Les chemins', sub: 'Passer d’une gamme à l’autre', c: 'pink' },
  { path: 'cercle', emoji: '🧭', title: 'Le cercle', sub: 'Quintes et armures', c: 'peach' },
  { path: 'accords', emoji: '🎶', title: 'Les accords', sub: 'Enchaîner des accords', c: 'lav' },
  { path: 'jouer', emoji: '🎮', title: 'Jouer', sub: 'Petits jeux et étoiles', c: 'mint' },
  { path: 'micro', emoji: '🎤', title: 'Mon instrument', sub: 'Accordeur et micro', c: 'yellow' },
];

function sun() {
  const svg = s('svg', { viewBox: '0 0 200 110', class: 'sun', 'aria-hidden': 'true' });
  const defs = s('defs', null,
    s('linearGradient', { id: 'sunG', x1: 0, y1: 0, x2: 0, y2: 1 },
      s('stop', { offset: '0%', 'stop-color': '#ffe7a3' }), s('stop', { offset: '55%', 'stop-color': '#ffa3c7' }), s('stop', { offset: '100%', 'stop-color': '#c79bff' })),
    s('clipPath', { id: 'sunClip' }, s('circle', { cx: 100, cy: 62, r: 46 })));
  svg.append(defs);
  const g = s('g', { 'clip-path': 'url(#sunClip)' });
  g.append(s('rect', { x: 50, y: 14, width: 100, height: 100, fill: 'url(#sunG)' }));
  [64, 74, 83, 91, 98].forEach((y, i) => g.append(s('rect', { x: 40, y, width: 120, height: 2 + i * 0.9, fill: '#1a1236' })));
  svg.append(g);
  for (let i = 0; i < 6; i++) svg.append(s('line', { x1: 0, x2: 200, y1: 92 + i * 3.4 + i * i * 0.6, y2: 92 + i * 3.4 + i * i * 0.6, class: 'grid-l' }));
  for (let i = -6; i <= 6; i++) svg.append(s('line', { x1: 100 + i * 9, y1: 92, x2: 100 + i * 34, y2: 110, class: 'grid-l' }));
  return svg;
}

export function homeScreen(root) {
  const stars = totalStars();
  root.append(
    h('header', { class: 'home-head' },
      h('button', { class: 'icon-btn settings', 'aria-label': 'Réglages', onclick: () => go('reglages') }, '⚙️'),
      sun(),
      h('h1', { class: 'logo' }, 'GammeWave'),
      h('p', { class: 'tagline' }, 'Les gammes et les modes, en couleurs'),
      h('div', { class: 'star-count', 'aria-label': `${stars} étoiles gagnées` }, '★ ', String(stars))),
    h('nav', { class: 'tiles' }, TILES.map((t) => h('button', { class: 'tile t-' + t.c, onclick: () => go(t.path) },
      h('span', { class: 'tile-emoji', 'aria-hidden': 'true' }, t.emoji),
      h('span', { class: 'tile-title' }, t.title),
      h('span', { class: 'tile-sub' }, t.sub)))),
    h('p', { class: 'foot' }, 'Fonctionne sans Internet, même en mode avion.'),
  );
}
