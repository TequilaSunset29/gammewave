import { h, clear } from '../dom.js';
import {
  appBar, go, tonicPicker, scaleButton, scaleDisplay, comparison, linesBox, replacePath,
  encodeTonic, decodeTonic, playMidi, segmented,
} from '../ui.js';
import { settings, isAdvanced, remember, recall } from '../store.js';
import {
  getScale, defaultTonic, spellScale, chooseOctave, fullName, tonicPc, MODE_LADDER,
  enharmonicTonic, keySignature, tonicLabel, noteLabel, sameTonic,
} from '../theory.js';
import { renderStaff } from '../render/staff.js';
import { playSequence, playNote } from '../audio.js';

export const PATHS = [
  {
    id: 'mineures', emoji: '🌗', title: 'Le chemin des mineures',
    desc: 'De la majeure à la mineure naturelle, une seule note à la fois.',
    steps: [
      { s: 'major', text: 'On part de la gamme majeure. Pour arriver à la mineure naturelle, on va baisser une seule note à chaque étape.' },
      { s: 'melodic_minor', text: 'Mineure mélodique : seule la 3e note a changé. C’est elle qui rend la gamme « mineure ». C’est la plus lumineuse des mineures.' },
      { s: 'harmonic_minor', text: 'Mineure harmonique : on baisse aussi la 6e. Regarde le grand saut d’un ton et demi entre la 6e et la 7e : c’est son parfum d’Orient !' },
      { s: 'natural_minor', text: 'Mineure naturelle : on baisse enfin la 7e. Elle a les mêmes notes qu’une gamme majeure qui commence ailleurs (va voir « Les cousines ») !' },
    ],
  },
  {
    id: 'lumiere', emoji: '🌈', title: 'L’échelle de lumière',
    desc: 'Les 7 modes, du plus lumineux au plus sombre.',
    steps: MODE_LADDER.map((id, i) => ({ s: id, asMode: true, text: i === 0 ? 'Le lydien est le plus lumineux des modes. Descendons marche par marche !' : null })),
  },
  {
    id: 'cousines', emoji: '🏠', title: 'Les cousines',
    desc: 'Mêmes notes, autre maison : la majeure et sa mineure relative.',
    steps: [
      { s: 'major', text: 'Prends une gamme majeure…' },
      { s: 'natural_minor', fromDegree: 6, text: '…et commence sur sa 6e note : voici sa cousine mineure (on dit sa « relative »), avec exactement les mêmes notes !' },
    ],
  },
  {
    id: 'penta', emoji: '🌸', title: 'Vers la pentatonique',
    desc: 'On enlève les deux notes qui frottent.',
    steps: [
      { s: 'major', text: 'La gamme majeure a 7 notes, avec deux demi-tons.' },
      { s: 'pent_major', text: 'On enlève la 4e et la 7e : il reste 5 notes, sans aucun demi-ton. Elles sonnent bien ensemble : parfait pour improviser !' },
    ],
  },
  {
    id: 'blues', emoji: '🎷', title: 'Vers le blues',
    desc: 'De la mineure naturelle à la gamme blues.',
    steps: [
      { s: 'natural_minor', text: 'On part de la mineure naturelle.' },
      { s: 'pent_minor', text: 'Pentatonique mineure : on enlève la 2e et la 6e. C’est la gamme préférée des guitaristes rock !' },
      { s: 'blues', text: 'Blues : on ajoute une note qui grince entre la 4e et la 5e. C’est la « blue note ».' },
    ],
  },
  {
    id: 'quintes', emoji: '🧭', title: 'Le tour des quintes',
    desc: 'Un ♯ de plus à chaque quinte, un ♭ de plus à chaque quarte, jusqu’à boucler le cercle.',
    tour: true, steps: [{ s: 'major' }],
  },
];

// ---------- Le tour des quintes : 7 pas dans un sens, puis le bouclage enharmonique ----------

const nextOnCircle = (t, sc, up) => {
  const n = spellScale(t, sc).find((x) => x.num === (up ? 5 : 4));
  return { letter: n.letter, acc: n.acc };
};

export function tourSteps(dir, kind) {
  const up = dir === 'up';
  const sc = getScale(kind === 'maj' ? 'major' : 'natural_minor');
  let t = kind === 'maj' ? { letter: 0, acc: 0 } : { letter: 5, acc: 0 };
  const out = [{ s: sc.id, tonic: t, role: 'start' }];
  for (let k = 1; k <= 7; k++) {
    t = nextOnCircle(t, sc, up);
    out.push({ s: sc.id, tonic: t, role: 'step', k });
  }
  const enh = enharmonicTonic(t) || defaultTonic(tonicPc(t), sc);
  out.push({ s: sc.id, tonic: enh, role: 'loop' });
  return out;
}

function tourText(steps, i, dir, kind, N) {
  const up = dir === 'up';
  const sc = getScale(steps[0].s);
  const st = steps[i];
  const name = (x) => fullName(x.tonic, sc, N);
  const sign = up ? '♯' : '♭';
  if (st.role === 'start') {
    return up
      ? `On part de ${name(st)} : aucune altération. À chaque pas, la nouvelle maison est la 5e note de la gamme précédente : on monte d’une quinte, et un dièse apparaît.`
      : `On part de ${name(st)} : aucune altération. À chaque pas, la nouvelle maison est la 4e note de la gamme précédente : on monte d’une quarte (c’est comme descendre d’une quinte), et un bémol apparaît.`;
  }
  if (st.role === 'step') {
    // Le nouveau dièse est la 7e note (majeur) ou la 2e (mineur) ; le nouveau bémol, la 4e (majeur) ou la 6e (mineur).
    const deg = up ? (kind === 'maj' ? 7 : 2) : (kind === 'maj' ? 4 : 6);
    const n = spellScale(st.tonic, sc).find((x) => x.num === deg);
    const lines = [
      `${tonicLabel(st.tonic, N)} est la ${up ? '5e' : '4e'} note de ${name(steps[i - 1])}.`,
      `Un ${up ? 'dièse' : 'bémol'} de plus : ${noteLabel(n, N)}, c’est la ${deg}e note de la nouvelle gamme. Total : ${st.k} ${sign}.`,
    ];
    const enh = st.k === 6 && enharmonicTonic(st.tonic);
    if (enh) lines.push(`Astuce : ${name(st)} (6 ${sign}) sonne comme ${fullName(enh, sc, N)} (6 ${up ? '♭' : '♯'}). On pourrait déjà passer de l’autre côté du cercle ici.`);
    if (st.k === 7) lines.push(`C’est le maximum : les 7 notes sont ${up ? 'dièsées' : 'bémolisées'} !`);
    return lines.join(' ');
  }
  // Bouclage : même son, autre orthographe, puis on revient à la maison par l’autre côté.
  const last = steps[i - 1];
  const sigLast = keySignature(spellScale(last.tonic, sc));
  const sigEnh = keySignature(spellScale(st.tonic, sc));
  const sigTxt = (g) => (g.count ? `${g.count} ${g.type > 0 ? '♯' : '♭'}` : 'aucune altération');
  const chain = [];
  let t = st.tonic;
  for (let k = 0; k < 12 && !sameTonic(t, steps[0].tonic); k++) {
    t = nextOnCircle(t, sc, up);
    chain.push(tonicLabel(t, N));
  }
  return `${name(last)} (${sigTxt(sigLast)}) sonne exactement comme ${name(st)} (${sigTxt(sigEnh)}) : mêmes touches sur le piano, mêmes cases sur la guitare. On dit qu’elles sont « enharmoniques ». `
    + `On continue de l’autre côté du cercle, et les ${up ? 'bémols' : 'dièses'} disparaissent un par un : ${tonicLabel(st.tonic, N)} → ${chain.join(' → ')}. `
    + `12 ${up ? 'quintes' : 'quartes'}, et le cercle est bouclé !`;
}

export function pathsScreen(root, params) {
  if (params[0]) {
    const path = PATHS.find((p) => p.id === params[0]);
    if (path) return pathView(root, path, params);
  }
  root.append(appBar('Les chemins'),
    h('p', { class: 'intro' }, 'Pour passer d’une gamme à une autre, il suffit souvent de changer une ou deux notes. Suis un chemin, pas à pas !'),
    h('div', { class: 'cards' },
      PATHS.map((p) => h('button', { class: 'path-card', onclick: () => go('chemins/' + p.id) },
        h('span', { class: 'emoji big' }, p.emoji),
        h('span', { class: 'grow' }, h('b', null, p.title), h('small', null, p.desc)),
        h('span', { class: 'caret' }, '›'))),
      h('button', { class: 'path-card alt', onclick: () => go('comparer') },
        h('span', { class: 'emoji big' }, '⚖️'),
        h('span', { class: 'grow' }, h('b', null, 'Comparer deux gammes'), h('small', null, 'Choisis-en deux et vois ce qui change.')),
        h('span', { class: 'caret' }, '›'))));
}

function pathView(root, path, params) {
  const N = settings.notation;
  const first = getScale(path.steps[0].s);
  let tonic = decodeTonic(params[1]) || defaultTonic(recall('paths.pc', 0), first);
  let step = 0;

  root.append(appBar(path.title));
  const picker = tonicPicker({ tonic, scale: first, onChange: (t) => { tonic = t; remember('paths.pc', tonicPc(t)); update(); } });
  const stepsBar = h('div', { class: 'steps' });
  const title = h('h2', { class: 'scale-title' });
  const explain = h('div');
  const display = scaleDisplay();
  const nav = h('div', { class: 'row wrap play-row' });
  let dir = recall('tour.dir', 'up');
  let kind = recall('tour.kind', 'maj');
  if (path.tour) {
    root.append(h('div', { class: 'tour-pick' },
      segmented([{ value: 'up', label: '↻ Quintes (♯)' }, { value: 'down', label: '↺ Quartes (♭)' }], dir,
        (v) => { dir = v; remember('tour.dir', v); step = 0; update(); }, 'small'),
      segmented([{ value: 'maj', label: '☀️ Majeures' }, { value: 'min', label: '🌧️ Mineures' }], kind,
        (v) => { kind = v; remember('tour.kind', v); step = 0; update(); }, 'small')),
    stepsBar, title, nav, explain, display.el);
  } else {
    root.append(h('div', { class: 'label' }, 'Note de départ'), picker.el, stepsBar, title, nav, explain, display.el);
  }

  function chain() {
    if (path.tour) {
      const raw = tourSteps(dir, kind);
      return raw.map((st, i) => ({ ...st, scale: getScale(st.s), text: tourText(raw, i, dir, kind, N) }));
    }
    const out = [];
    let t = tonic;
    path.steps.forEach((st, i) => {
      const sc = getScale(st.s);
      if (i > 0 && st.fromDegree) {
        const prev = spellScale(t, getScale(path.steps[i - 1].s));
        const n = prev.find((x) => x.num === st.fromDegree);
        t = { letter: n.letter, acc: n.acc };
      }
      out.push({ ...st, scale: sc, tonic: t });
    });
    return out;
  }

  function update() {
    replacePath(path.tour ? `chemins/${path.id}` : `chemins/${path.id}/${encodeTonic(tonic)}`);
    const steps = chain();
    const cur = steps[step];
    clear(stepsBar);
    steps.forEach((st, i) => stepsBar.append(h('button', {
      class: 'step' + (i === step ? ' on' : '') + (i < step ? ' done' : ''),
      onclick: () => { step = i; update(); },
    }, h('span', { class: 'step-n' }, String(i + 1)), `${st.role === 'loop' ? '🔁' : st.scale.emoji} ${fullName(st.tonic, st.scale, N, { asMode: st.asMode })}`)));

    const oct = chooseOctave(cur.tonic, settings.clef);
    const shown = spellScale(cur.tonic, cur.scale, { octave: oct, withOctave: true });
    title.textContent = `${cur.scale.emoji} ${fullName(cur.tonic, cur.scale, N, { asMode: cur.asMode })}`;
    clear(explain);
    let prevShown = null;
    const keySig = path.tour ? keySignature(shown) : null;
    if (step > 0) {
      const p = steps[step - 1];
      prevShown = spellScale(p.tonic, p.scale, { octave: chooseOctave(p.tonic, settings.clef), withOctave: true });
    }
    if (cur.role === 'loop') {
      explain.append(linesBox([cur.text]));
      display.update({ notes: shown, keySig });
    } else if (step > 0) {
      const p = steps[step - 1];
      const sameOct = p.tonic.letter === cur.tonic.letter && p.tonic.acc === cur.tonic.acc;
      const a = sameOct ? spellScale(p.tonic, p.scale, { octave: oct }) : prevShown.slice(0, -1);
      const cmp = comparison(a, shown.slice(0, -1), shown);
      explain.append(linesBox([cur.text, ...cmp.lines].filter(Boolean)));
      display.update({ notes: shown, marks: cmp.marks, ghosts: cmp.ghosts, staffGhosts: cmp.staffGhosts, keySig });
    } else {
      explain.append(linesBox([cur.text || path.desc]));
      display.update({ notes: shown, keySig });
    }

    clear(nav);
    nav.append(...[
      h('button', { class: 'btn', disabled: step === 0 ? true : null, onclick: () => { step--; update(); } }, '◀'),
      h('button', { class: 'btn primary', onclick: () => display.play('updown') }, '▶ Écouter'),
      prevShown ? h('button', {
        class: 'btn',
        onclick: () => {
          const pm = prevShown.map((n) => playMidi(n.midi));
          playSequence([...pm, null, null, ...shown.map((n) => playMidi(n.midi))], {
            instrument: settings.instrument,
            onStep: (k) => { if (k >= pm.length + 2) display.lightNote(k - pm.length - 2); },
          });
        },
      }, '⇄ Avant / après') : null,
      h('button', { class: 'btn', disabled: step === steps.length - 1 ? true : null, onclick: () => { step++; update(); } }, 'Étape suivante ▶')].filter(Boolean));
  }
  update();
}

// ---------- Comparer deux gammes librement ----------

export function compareScreen(root, params) {
  const N = settings.notation;
  const okScale = (id, fb) => { const sc = getScale(id || fb); return sc.advanced && !isAdvanced() ? getScale(fb) : sc; };
  let a = okScale(params[1] || recall('cmp.a'), 'major');
  let b = okScale(params[2] || recall('cmp.b'), 'natural_minor');
  let tonic = decodeTonic(params[0]) || decodeTonic(recall('cmp.tonic')) || defaultTonic(0, a);

  root.append(appBar('Comparer deux gammes'));
  const picker = tonicPicker({ tonic, scale: a, onChange: (t) => { tonic = t; update(); } });
  const aBtn = scaleButton({ scale: a, title: 'Gamme de départ', onChange: (sc) => { a = sc; update(); } });
  const bBtn = scaleButton({ scale: b, title: 'Gamme d’arrivée', onChange: (sc) => { b = sc; update(); } });
  const swap = h('button', {
    class: 'icon-btn swap', 'aria-label': 'Échanger les deux gammes',
    onclick: () => { [a, b] = [b, a]; aBtn.set(a); bBtn.set(b); update(); },
  }, '⇅');
  const title = h('h2', { class: 'scale-title small' });
  const aBox = h('div', { class: 'card staff-card' });
  const explain = h('div');
  const display = scaleDisplay();
  const playRow = h('div', { class: 'row wrap play-row' });
  root.append(
    h('section', { class: 'controls' },
      h('div', { class: 'label' }, 'Note de départ'), picker.el,
      h('div', { class: 'cmp-pick' },
        h('div', { class: 'grow' }, h('div', { class: 'label' }, 'Avant'), aBtn.el, h('div', { class: 'label' }, 'Après'), bBtn.el),
        swap)),
    title, playRow, h('div', { class: 'label' }, 'Avant'), aBox, explain, h('div', { class: 'label' }, 'Après'), display.el);

  function update() {
    remember('cmp.a', a.id);
    remember('cmp.b', b.id);
    remember('cmp.tonic', encodeTonic(tonic));
    replacePath(`comparer/${encodeTonic(tonic)}/${a.id}/${b.id}`);
    const oct = chooseOctave(tonic, settings.clef);
    const aNotes = spellScale(tonic, a, { octave: oct, withOctave: true });
    const bNotes = spellScale(tonic, b, { octave: oct, withOctave: true });
    title.textContent = `${a.emoji} ${fullName(tonic, a, N)}  →  ${b.emoji} ${fullName(tonic, b, N)}`;
    clear(aBox);
    const staff = renderStaff({
      notes: aNotes, clef: settings.clef, notation: N, showNames: settings.showNames, showDegrees: isAdvanced(),
      onNote: (i) => { playNote(playMidi(aNotes[i].midi), settings.instrument); staff.light(i); },
    });
    aBox.append(staff.el);
    const cmp = comparison(aNotes.slice(0, -1), bNotes.slice(0, -1), bNotes);
    clear(explain);
    const n = cmp.diff.count;
    explain.append(linesBox([
      n === 0 ? 'Aucune note ne change !' : `${n} changement${n > 1 ? 's' : ''} :`,
      ...cmp.lines,
    ]));
    display.update({ notes: bNotes, marks: cmp.marks, ghosts: cmp.ghosts, staffGhosts: cmp.staffGhosts });
    clear(playRow);
    const am = aNotes.map((x) => playMidi(x.midi));
    const bm = bNotes.map((x) => playMidi(x.midi));
    playRow.append(
      h('button', { class: 'btn', onclick: () => playSequence(am, { instrument: settings.instrument, onStep: (k) => staff.light(k) }) }, '▶ Avant'),
      h('button', { class: 'btn', onclick: () => display.play('up') }, '▶ Après'),
      h('button', {
        class: 'btn primary',
        onclick: () => playSequence([...am, null, null, ...bm], {
          instrument: settings.instrument,
          onStep: (k) => (k < am.length ? staff.light(k) : k >= am.length + 2 && display.lightNote(k - am.length - 2)),
        }),
      }, '⇄ Avant puis après'));
  }
  update();
}
