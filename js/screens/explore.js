import { h, clear } from '../dom.js';
import {
  appBar, tonicPicker, scaleButton, scaleDisplay, replacePath, encodeTonic, decodeTonic, go,
} from '../ui.js';
import { settings, isAdvanced, remember, recall } from '../store.js';
import {
  getScale, defaultTonic, spellScale, chooseOctave, noteLabel, degreeText, intervalName,
  neighbours, relatives, fullName, tonicPc,
} from '../theory.js';

export function exploreScreen(root, params) {
  let scale = getScale(params[1] || recall('explore.scale', 'major'));
  if (scale.advanced && !isAdvanced()) scale = getScale('major');
  let tonic = decodeTonic(params[0]) || decodeTonic(recall('explore.tonic')) || defaultTonic(0, scale);
  const N = settings.notation;

  root.append(appBar('Découvrir'));
  const picker = tonicPicker({ tonic, scale, onChange: (t) => { tonic = t; refresh(); } });
  const sbtn = scaleButton({
    scale,
    onChange: (sc) => {
      scale = sc;
      tonic = defaultTonic(tonicPc(tonic), sc);
      picker.set(tonic, sc);
      refresh();
    },
  });
  const title = h('h2', { class: 'scale-title' });
  const mood = h('p', { class: 'mood' });
  const display = scaleDisplay();
  const extraPlay = h('div', { class: 'row wrap' });
  const playRow = h('div', { class: 'row wrap play-row' },
    h('button', { class: 'btn primary', onclick: () => display.play('updown') }, '▶ Écouter'),
    h('button', { class: 'btn', onclick: () => display.play('up') }, '↗ Monter'),
    h('button', { class: 'btn', onclick: () => display.play('down') }, '↘ Descendre'));
  const info = h('div', { class: 'card info' });
  const rel = h('div', { class: 'card rel' });

  root.append(
    h('section', { class: 'controls' }, h('div', { class: 'label' }, 'Note de départ'), picker.el, h('div', { class: 'label' }, 'Gamme'), sbtn.el),
    title, mood, playRow, extraPlay, display.el, info, rel,
  );

  function refresh() {
    remember('explore.scale', scale.id);
    remember('explore.tonic', encodeTonic(tonic));
    replacePath(`decouvrir/${encodeTonic(tonic)}/${scale.id}`);
    const octave = chooseOctave(tonic, settings.clef);
    const notes = spellScale(tonic, scale, { octave, withOctave: true });
    title.textContent = `${scale.emoji} ${fullName(tonic, scale, N)}`;
    mood.textContent = `Une gamme ${scale.mood}. ${notes.length - 1} notes différentes.`;
    display.update({ notes });

    clear(extraPlay);
    if (scale.desc) {
      const desc = spellScale(tonic, scale, { octave, withOctave: true, descending: true });
      extraPlay.append(h('button', { class: 'btn small', onclick: () => display.play('updown', { descNotes: desc }) },
        '▶ Version classique : redescend en mineure naturelle'));
    }

    clear(info);
    info.append(h('div', { class: 'card-label' }, 'Ses notes'),
      h('p', { class: 'note-list' }, notes.slice(0, -1).map((n) => h('span', { class: 'nchip', style: { '--kc': `var(--n${n.letter})` } }, noteLabel(n, N)))));
    if (isAdvanced()) {
      info.append(h('div', { class: 'card-label' }, 'Formule'),
        h('p', { class: 'formula' }, scale.degrees.map(degreeText).join('  ')),
        h('ul', { class: 'intervals' }, notes.slice(1, -1).map((n) => h('li', null, h('b', null, noteLabel(n, N)), ' : ', intervalName(n.degree)))));
    } else {
      info.append(h('p', { class: 'hint' }, 'Touche les notes du clavier, de la portée ou de l’escalier pour les entendre.'));
    }
    if (scale.desc) {
      info.append(h('p', { class: 'hint' }, 'En musique classique, la mineure mélodique monte avec la 6e et la 7e notes hautes, puis redescend comme la mineure naturelle. En jazz, elle reste pareille dans les deux sens.'));
    }

    clear(rel);
    const cousins = relatives(tonic, scale, { advanced: isAdvanced() });
    const neigh = neighbours(tonic, scale, { advanced: isAdvanced() });
    if (cousins.length) {
      rel.append(h('div', { class: 'card-label' }, '🏠 Ses cousines : les mêmes notes, une autre maison'),
        h('div', { class: 'chips' }, cousins.map((c) => h('button', {
          class: 'chip', onclick: () => go(`decouvrir/${encodeTonic(c.tonic)}/${c.scale.id}`),
        }, `${c.scale.emoji} ${fullName(c.tonic, c.scale, N)}`))));
    }
    if (neigh.length) {
      rel.append(h('div', { class: 'card-label' }, '🔀 Ses voisines : une seule note change'),
        h('div', { class: 'chips' }, neigh.map((n) => h('button', {
          class: 'chip', onclick: () => go(`comparer/${encodeTonic(tonic)}/${scale.id}/${n.scale.id}`),
        }, `${n.scale.emoji} ${n.scale.name} (${noteLabel(n.change.from, N)} → ${noteLabel(n.change.to, N)})`))));
    }
    rel.style.display = cousins.length || neigh.length ? '' : 'none';
  }
  refresh();
}
