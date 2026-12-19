import { h, clear } from '../dom.js';
import {
  appBar, segmented, tonicPicker, scaleDisplay, comparison, linesBox, replacePath, encodeTonic, decodeTonic, playMidi,
} from '../ui.js';
import { settings, remember, recall } from '../store.js';
import {
  getScale, defaultTonic, spellScale, chooseOctave, noteLabel, diffScales, fullName, tonicLabel,
  MODE_LADDER, MODE_BY_DEGREE,
} from '../theory.js';
import { playSequence, stopAll } from '../audio.js';

const MAJOR = getScale('major');
const modeName = (sc) => sc.modeName || sc.name;
const vowel = (w) => /^[aeiouyéèêîïô]/i.test(w);
// « Du dorien à l’éolien », « De l’ionien au mixolydien »
const fromTo = (a, b) => `${vowel(a) ? 'De l’' : 'Du '}${a.toLowerCase()} ${vowel(b) ? 'à l’' : 'au '}${b.toLowerCase()}`;

export function modesScreen(root, params) {
  let tab = params[0] === 'notes' ? 'notes' : 'maison';
  const N = settings.notation;
  let tonic = decodeTonic(recall('modes.tonic')) || defaultTonic(0, MAJOR);
  let idx = recall('modes.idx', 1);
  let parent = decodeTonic(recall('modes.parent')) || defaultTonic(0, MAJOR);
  let deg = recall('modes.deg', 1);

  root.append(appBar('Les modes'));
  const seg = h('div');
  const intro = h('p', { class: 'intro' });
  const body = h('div');
  root.append(seg, intro, body);

  function drawTabs() {
    clear(seg);
    seg.append(segmented([{ value: 'maison', label: '☀️ Même maison' }, { value: 'notes', label: '🏠 Mêmes notes' }], tab, (v) => {
      tab = v;
      render();
    }, 'wide'));
  }

  function render() {
    stopAll();
    clear(body);
    replacePath('modes/' + tab);
    if (tab === 'maison') ladder();
    else rotation();
  }

  // ----- L'échelle de lumière : même tonique, du plus lumineux au plus sombre -----
  function ladder() {
    intro.textContent = 'Tous les modes partent de la même note, la « maison ». Du plus lumineux au plus sombre, à chaque marche une seule note descend d’un demi-ton.';
    const picker = tonicPicker({ tonic, scale: MAJOR, onChange: (t) => { tonic = t; remember('modes.tonic', encodeTonic(t)); update(); } });
    const list = h('div', { class: 'ladder', role: 'list' });
    const title = h('h2', { class: 'scale-title' });
    const mood = h('p', { class: 'mood' });
    const explain = h('div');
    const display = scaleDisplay({ stairs: false });
    const nav = h('div', { class: 'row wrap play-row' },
      h('button', { class: 'btn', onclick: () => select(Math.max(0, idx - 1)) }, '▲ Plus lumineux'),
      h('button', { class: 'btn', onclick: () => select(Math.min(6, idx + 1)) }, '▼ Plus sombre'),
      h('button', { class: 'btn primary', onclick: () => display.play('updown') }, '▶ Écouter'),
      h('button', { class: 'btn', onclick: beforeAfter }, '⇄ Avant / après'));
    body.append(h('div', { class: 'label' }, 'La maison'), picker.el, h('div', { class: 'ladder-head' }, h('span', null, '☀️ lumineux')), list,
      h('div', { class: 'ladder-head' }, h('span', null, '🌑 sombre')), title, mood, nav, explain, display.el);

    let cur = [], prev = null;
    function select(i) { idx = i; remember('modes.idx', i); update(); }
    function beforeAfter() {
      if (!prev) return display.play('up');
      const p = prev.map((n) => playMidi(n.midi));
      playSequence([...p, null, null, ...cur.map((n) => playMidi(n.midi))], {
        instrument: settings.instrument,
        onStep: (k) => { if (k >= p.length + 2) display.lightNote(k - p.length - 2); },
      });
    }
    function update() {
      clear(list);
      MODE_LADDER.forEach((id, i) => {
        const sc = getScale(id);
        const notes = spellScale(tonic, sc);
        const ch = i > 0 ? diffScales(spellScale(tonic, getScale(MODE_LADDER[i - 1])), notes).changed[0] : null;
        list.append(h('button', { class: `ladder-row lv${i}` + (i === idx ? ' on' : ''), role: 'listitem', onclick: () => select(i) },
          h('span', { class: 'emoji' }, sc.emoji),
          h('span', { class: 'grow' }, h('b', null, modeName(sc)), sc.modeName ? h('small', null, ` (${sc.name.toLowerCase()})`) : null,
            h('span', { class: 'ladder-mood' }, sc.mood)),
          ch ? h('span', { class: 'ladder-chip', title: 'La note qui descend' }, '↓ ' + noteLabel(ch.to, N)) : h('span', { class: 'ladder-chip empty' }, '')));
      });
      const sc = getScale(MODE_LADDER[idx]);
      const oct = chooseOctave(tonic, settings.clef);
      const shown = spellScale(tonic, sc, { octave: oct, withOctave: true });
      cur = shown;
      title.textContent = `${sc.emoji} ${fullName(tonic, sc, N, { asMode: true })}`;
      mood.textContent = `Une couleur ${sc.mood}.`;
      clear(explain);
      if (idx > 0) {
        const psc = getScale(MODE_LADDER[idx - 1]);
        prev = spellScale(tonic, psc, { octave: oct, withOctave: true });
        const cmp = comparison(prev.slice(0, -1), shown.slice(0, -1), shown);
        explain.append(linesBox([`${fromTo(modeName(psc), modeName(sc))} :`, ...cmp.lines]));
        display.update({ notes: shown, marks: cmp.marks, ghosts: cmp.ghosts });
      } else {
        prev = null;
        explain.append(linesBox(['Le lydien est le plus lumineux : sa 4e note est haute (un demi-ton au-dessus de la majeure).']));
        const cmp = comparison(spellScale(tonic, MAJOR), shown.slice(0, -1), shown);
        display.update({ notes: shown, marks: cmp.marks });
      }
    }
    update();
  }

  // ----- Mêmes notes, autre maison : les modes de la gamme majeure -----
  function rotation() {
    intro.textContent = 'Les 7 modes utilisent les notes d’une gamme majeure. Chacun choisit une autre note comme maison : sa couleur change !';
    const picker = tonicPicker({ tonic: parent, scale: MAJOR, onChange: (t) => { parent = t; remember('modes.parent', encodeTonic(t)); update(); } });
    const houses = h('div', { class: 'houses' });
    const title = h('h2', { class: 'scale-title' });
    const text = h('div');
    const display = scaleDisplay({ stairs: true });
    const actions = h('div', { class: 'row wrap play-row' });
    body.append(h('div', { class: 'label' }, 'Les notes de la gamme majeure de…'), picker.el,
      h('div', { class: 'label' }, 'Choisis la maison'), houses, title, actions, text, display.el);

    function update() {
      const pNotes = spellScale(parent, MAJOR);
      clear(houses);
      pNotes.forEach((n, i) => {
        const sc = getScale(MODE_BY_DEGREE[i]);
        houses.append(h('button', { class: 'house' + (i === deg ? ' on' : ''), style: { '--kc': `var(--n${n.letter})` }, onclick: () => { deg = i; remember('modes.deg', i); update(); } },
          h('span', { class: 'house-roof', 'aria-hidden': 'true' }),
          h('span', { class: 'house-note' }, noteLabel(n, N)),
          h('span', { class: 'house-mode' }, modeName(sc))));
      });
      const sc = getScale(MODE_BY_DEGREE[deg]);
      const t = { letter: pNotes[deg].letter, acc: pNotes[deg].acc };
      const notes = spellScale(t, sc, { octave: chooseOctave(t, settings.clef), withOctave: true });
      title.textContent = `${sc.emoji} ${fullName(t, sc, N, { asMode: true })}`;
      clear(text);
      text.append(linesBox([
        deg === 0
          ? `C’est la gamme majeure elle-même : la maison est ${tonicLabel(parent, N)}.`
          : `${fullName(t, sc, N, { asMode: true })} utilise les notes de ${tonicLabel(parent, N)} majeur, mais sa maison est ${tonicLabel(t, N)}.`,
        `Une couleur ${sc.mood}.`,
        sc.modeName ? `On l’appelle aussi « ${sc.name.toLowerCase()} ».` : null,
      ].filter(Boolean)));
      clear(actions);
      actions.append(
        h('button', { class: 'btn primary', onclick: () => display.play('updown') }, '▶ Écouter'),
        h('button', {
          class: 'btn',
          onclick: () => {
            tonic = parent;
            idx = MODE_LADDER.indexOf(sc.id);
            remember('modes.tonic', encodeTonic(tonic));
            remember('modes.idx', idx);
            tab = 'maison';
            drawTabs();
            render();
          },
        }, `☀️ Et en partant de ${tonicLabel(parent, N)} ?`));
      display.update({ notes });
    }
    update();
  }

  drawTabs();
  render();
}
