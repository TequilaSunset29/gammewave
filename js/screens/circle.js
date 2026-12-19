import { h, clear } from '../dom.js';
import { appBar, go, scaleDisplay, linesBox, encodeTonic } from '../ui.js';
import { settings, remember, recall } from '../store.js';
import {
  CIRCLE, getScale, spellScale, chooseOctave, keySignature, tonicLabel, spell, accText, pcSet, mod,
} from '../theory.js';
import { renderCircle } from '../render/circle.js';

const MAJOR = getScale('major');
const MINOR = getScale('natural_minor');

export function circleScreen(root) {
  const N = settings.notation;
  let sel = recall('circle.i', 0);
  let ring = recall('circle.ring', 'maj');
  let useAlt = false;

  root.append(appBar('Le cercle des quintes'),
    h('p', { class: 'intro' }, 'Dehors : les gammes majeures. Dedans : leurs cousines mineures, qui ont les mêmes notes. Un cran vers la droite, et un ♯ apparaît (ou un ♭ disparaît).'));
  const circleBox = h('div', { class: 'circle-box' });
  const title = h('h2', { class: 'scale-title' });
  const sigLine = h('p', { class: 'mood' });
  const actions = h('div', { class: 'row wrap play-row' });
  const explain = h('div');
  const display = scaleDisplay({ stairs: false });
  root.append(circleBox, title, sigLine, actions, explain, display.el);

  const tonics = (i, alt = false) => {
    const c = CIRCLE[mod(i, 12)];
    return alt && c.alt ? { maj: c.alt.maj, min: c.alt.min } : { maj: c.maj, min: c.min };
  };

  function neighbourLine(fromMaj, i, arrow) {
    const t = tonics(i, mod(i, 12) === 6 && useAlt).maj;
    const a = spellScale(fromMaj, MAJOR), b = spellScale(t, MAJOR);
    const pa = pcSet(a), pb = pcSet(b);
    const gone = a.find((n) => !pb.includes(n.pc));
    const come = b.find((n) => !pa.includes(n.pc));
    return `${arrow} Vers ${tonicLabel(t, N)} majeur : ${spell(gone.letter, gone.acc, N)} devient ${spell(come.letter, come.acc, N)}.`;
  }

  function update() {
    remember('circle.i', sel);
    remember('circle.ring', ring);
    clear(circleBox);
    circleBox.append(renderCircle({ notation: N, selected: sel, ring, onSelect: (i, r) => { sel = i; ring = r; useAlt = false; update(); } }).el);
    const { maj, min } = tonics(sel, useAlt);
    const t = ring === 'maj' ? maj : min;
    const sc = ring === 'maj' ? MAJOR : MINOR;
    const notes = spellScale(t, sc, { octave: chooseOctave(t, settings.clef), withOctave: true });
    const sig = keySignature(notes);
    title.textContent = ring === 'maj' ? `☀️ ${tonicLabel(maj, N)} majeur` : `🌧️ ${tonicLabel(min, N)} mineur`;
    sigLine.textContent = sig.count === 0
      ? 'Armure : aucune altération.'
      : `Armure : ${sig.count} ${sig.type > 0 ? 'dièse' : 'bémol'}${sig.count > 1 ? 's' : ''} (${sig.letters.map((l) => spell(l, 0, N) + accText(sig.type)).join(', ')}).`;
    clear(explain);
    explain.append(linesBox([
      ring === 'maj'
        ? `Sa cousine mineure : ${tonicLabel(min, N)} mineur (mêmes notes, la maison est sa 6e note).`
        : `Sa cousine majeure : ${tonicLabel(maj, N)} majeur (mêmes notes, la maison est sa 3e note).`,
      neighbourLine(maj, sel + 1, '↻'),
      neighbourLine(maj, sel - 1, '↺'),
    ]));
    clear(actions);
    actions.append(...[
      h('button', { class: 'btn primary', onclick: () => display.play('updown') }, '▶ Écouter'),
      h('button', { class: 'btn', onclick: () => { ring = ring === 'maj' ? 'min' : 'maj'; update(); } }, ring === 'maj' ? '🌧️ Voir la mineure' : '☀️ Voir la majeure'),
      CIRCLE[sel].alt ? h('button', { class: 'btn', onclick: () => { useAlt = !useAlt; update(); } }, `⇄ ${tonicLabel(tonics(sel, !useAlt)[ring], N)}`) : null,
      h('button', { class: 'btn', onclick: () => go(`decouvrir/${encodeTonic(t)}/${sc.id}`) }, '🔎 Découvrir')].filter(Boolean));
    display.update({ notes, keySig: sig });
  }
  update();
}
