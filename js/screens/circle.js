import { h, clear } from '../dom.js';
import { appBar, go, scaleDisplay, linesBox, encodeTonic, segmented } from '../ui.js';
import { settings, remember, recall, isAdvanced } from '../store.js';
import {
  CIRCLE, getScale, spellScale, chooseOctave, keySignature, tonicLabel, spell, accText, pcSet, mod,
  SHARP_ORDER, FLAT_ORDER, diatonicChords, spellPc, circleIndex, MODE_BY_DEGREE, fullName, tonicPc,
} from '../theory.js';
import { renderCircle, renderExpertCircle } from '../render/circle.js';
import { playNote } from '../audio.js';

const MAJOR = getScale('major');
const MINOR = getScale('natural_minor');

// Tonalités enharmoniques des cases 5, 6 et 7 (Si/Do♭, Fa♯/Sol♭, Ré♭/Do♯).
const ENH = {
  5: { maj: { letter: 0, acc: -1 }, min: { letter: 5, acc: -1 }, sig: -7 },
  7: { maj: { letter: 0, acc: 1 }, min: { letter: 5, acc: 1 }, sig: 7 },
};

const ANALYSES = [
  { value: 'none', label: 'Rien' },
  { value: 'chords', label: 'Accords' },
  { value: 'modes', label: 'Modes' },
  { value: 'dom', label: 'Dominantes' },
  { value: 'common', label: 'Communes' },
];
const MODE_SHORT = { major: 'ionien', dorian: 'dorien', phrygian: 'phrygien', lydian: 'lydien', mixolydian: 'mixo', natural_minor: 'éolien', locrian: 'locrien' };

export function chordName(root, suffix, N) {
  const r = tonicLabel(root, N);
  if (!suffix) return r;
  return N === 'fr' && /^[a-z]/i.test(suffix) ? `${r} ${suffix}` : r + suffix;
}

const sigText = (n) => (n === 0 ? '0' : `${Math.abs(n)}${n > 0 ? '♯' : '♭'}`);

export function circleScreen(root) {
  const N = settings.notation;
  let sel = recall('circle.i', 0);
  let ring = recall('circle.ring', 'maj');
  let useAlt = false;
  let expert = isAdvanced() && recall('circle.expert', false);
  let layers = { sig: true, enh: true, ...recall('circle.layers', {}) };
  let analysis = recall('circle.analysis', 'none');

  root.append(appBar('Le cercle des quintes'));
  const intro = h('p', { class: 'intro' });
  const modeRow = h('div', { class: 'row wrap' });
  const controls = h('div', { class: 'x-controls' });
  const circleBox = h('div', { class: 'circle-box' });
  const legend = h('p', { class: 'x-legend' });
  const title = h('h2', { class: 'scale-title' });
  const sigLine = h('p', { class: 'mood' });
  const actions = h('div', { class: 'row wrap play-row' });
  const explain = h('div');
  const sheet = h('div');
  const display = scaleDisplay({ stairs: false });
  root.append(intro, modeRow, controls, circleBox, legend, title, sigLine, actions, explain, sheet, display.el);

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

  function playChord(notes) {
    let m = 48 + notes[0].pc;
    if (m > 54) m -= 12;
    const midis = [m];
    for (const n of notes.slice(1)) {
      let x = midis[midis.length - 1] + mod(n.pc - midis[midis.length - 1], 12);
      if (x === midis[midis.length - 1]) x += 12;
      midis.push(x);
    }
    midis.forEach((x, k) => setTimeout(() => playNote(x, settings.instrument), k * 35));
  }

  // ---------- Vue experte ----------

  function expertModel(t, sc) {
    const notes = spellScale(t, sc);
    const chords = diatonicChords(notes);
    const tPc = notes[0].pc;
    const cellOf = (c) => (c.quality === 'maj' ? `maj:${circleIndex(c.pc)}` : c.quality === 'min' ? `min:${circleIndex(c.pc + 3)}` : `dim:${circleIndex(c.pc + 1)}`);
    // Dominante principale, dominantes secondaires (vers chaque accord majeur ou mineur sauf I) et substitution tritonique.
    const dom = { root: spellPc(chords[0].root.letter + 4, tPc + 7), label: 'V7', target: chords[0] };
    const secondaries = chords.slice(1).filter((c) => c.quality !== 'dim').map((c) => ({
      root: spellPc(c.root.letter + 4, c.pc + 7), label: `V/${c.numeral}`, target: c,
    }));
    const sub = { root: spellPc(dom.root.letter + 4, tPc + 1), label: 'subV7' };
    const parallel = ring === 'maj'
      ? { key: `min:${circleIndex(tPc + 3)}`, name: `${tonicLabel(t, N)} mineur` }
      : { key: `maj:${circleIndex(tPc)}`, name: `${tonicLabel(t, N)} majeur` };
    return { notes, chords, cellOf, dom, secondaries, sub, parallel, tPc };
  }

  function expertCells() {
    const cells = { maj: [], min: [], dim: [] }, out = [];
    const mS = N === 'fr' ? ' m' : 'm';
    for (let i = 0; i < 12; i++) {
      const c = CIRCLE[i];
      const altT = c.alt || ENH[i];
      const enhOn = layers.enh && altT;
      const lead = (t) => { const n = spellScale(t, MAJOR)[6]; return tonicLabel(n, N) + '°'; };
      cells.maj.push({ main: tonicLabel(c.maj, N), alt: enhOn ? tonicLabel(altT.maj, N) : null });
      cells.min.push({ main: tonicLabel(c.min, N) + mS, alt: enhOn ? tonicLabel(altT.min, N) + mS : null });
      cells.dim.push({ main: lead(c.maj), alt: null });
      if (layers.sig) {
        const newAcc = c.sig > 0 ? spell(SHARP_ORDER[c.sig - 1], 1, N) : c.sig < 0 ? spell(FLAT_ORDER[-c.sig - 1], -1, N) : '';
        out.push({ top: sigText(c.sig) + (enhOn ? ` · ${sigText(altT.sig)}` : ''), bottom: newAcc ? '+' + newAcc : 'aucune' });
      } else out.push(null);
    }
    return { cells, out };
  }

  function expertTags(model) {
    const tags = new Map();
    let focus = null;
    const add = (key, txt) => tags.set(key, tags.has(key) ? `${tags.get(key)} · ${txt}` : txt);
    if (analysis === 'chords' || analysis === 'modes') {
      focus = new Set();
      model.chords.forEach((c, k) => {
        const key = model.cellOf(c);
        focus.add(key);
        const modeId = MODE_BY_DEGREE[(k + (ring === 'maj' ? 0 : 5)) % 7];
        add(key, analysis === 'chords' ? c.numeral : MODE_SHORT[modeId]);
      });
    } else if (analysis === 'dom') {
      focus = new Set();
      const put = (d) => { const key = `maj:${circleIndex(tonicPc(d.root))}`; focus.add(key); add(key, d.label); };
      [model.dom, ...model.secondaries, model.sub].forEach(put);
      focus.add(model.parallel.key);
      add(model.parallel.key, 'homonyme');
      focus.add(`${ring}:${sel}`);
    } else if (analysis === 'common') {
      const mine = pcSet(model.notes);
      for (let i = 0; i < 12; i++) {
        const other = pcSet(spellScale(CIRCLE[i].maj, MAJOR));
        const n = other.filter((p) => mine.includes(p)).length;
        tags.set(`maj:${i}`, String(n));
      }
    }
    return { tags, focus };
  }

  function legendText() {
    return {
      none: 'Dehors : l’armure de chaque tonalité, et l’altération qui apparaît en avançant d’un cran. Anneaux : majeures, mineures relatives, puis l’accord diminué de la 7e note.',
      chords: 'Les 7 accords de la tonalité tiennent dans une fenêtre de 3 cases voisines : majeurs dehors, mineurs au milieu, diminué dedans.',
      modes: 'Les 7 modes qui utilisent exactement ces notes. Chacun part d’une autre note de la gamme.',
      dom: 'V7 : la dominante, qui ramène à la maison. V/x : la « dominante secondaire » qui mène vers l’accord x (toujours un cran à droite de lui). subV7 : la substitution tritonique, juste en face de V7. Homonyme : même tonique, autre couleur.',
      common: 'Nombre de notes en commun avec chaque tonalité majeure (et sa relative mineure) : 7 chez soi, 6 chez ses voisines, puis de moins en moins en s’éloignant.',
    }[analysis];
  }

  function renderSheet(model, t) {
    clear(sheet);
    const quality = { maj: 'majeur', min: 'mineur', dim: 'diminué', aug: 'augmenté' };
    const triadSuffix = { maj: '', min: 'm', dim: '°', aug: '+' };
    sheet.append(...[
      h('div', { class: 'x-section' },
        h('h3', null, '🎹 Les 7 accords (touche pour écouter)'),
        h('div', { class: 'x-chords' }, model.chords.map((c) => h('button', {
          class: 'x-chord q-' + c.quality,
          onclick: () => playChord([...c.notes, c.seventhNote]),
        }, h('span', { class: 'num' }, c.numeral), h('b', null, chordName(c.root, triadSuffix[c.quality], N)),
        h('small', null, chordName(c.root, c.seventh, N)), h('small', null, quality[c.quality]))))),
      ring === 'min' ? h('p', { class: 'x-legend' }, `En mineur, on hausse souvent la 7e note (mineure harmonique) : l’accord V devient majeur, ${chordName(model.dom.root, '7', N)}, pour mieux ramener vers ${tonicLabel(t, N)}.`) : null,
      h('div', { class: 'x-section' },
        h('h3', null, '🌈 Les 7 modes de ces notes'),
        h('div', { class: 'chips' }, model.chords.map((c, k) => {
          const modeId = MODE_BY_DEGREE[(k + (ring === 'maj' ? 0 : 5)) % 7];
          const sc = getScale(modeId);
          return h('button', { class: 'chip', onclick: () => go(`decouvrir/${encodeTonic(c.root)}/${modeId}`) }, `${sc.emoji} ${fullName(c.root, sc, N, { asMode: true })}`);
        }))),
      h('div', { class: 'x-section' },
        h('h3', null, '🔗 Les liens'),
        linesBox([
          `Dominante : ${chordName(model.dom.root, '7', N)} (V7) ramène vers ${tonicLabel(t, N)}.`,
          `Dominantes secondaires : ${model.secondaries.map((d) => `${chordName(d.root, '7', N)} → ${chordName(d.target.root, triadSuffix[d.target.quality], N)}`).join(', ')}.`,
          `Substitution tritonique : ${chordName(model.sub.root, '7', N)} peut remplacer ${chordName(model.dom.root, '7', N)} (elles partagent le triton).`,
          `Homonyme : ${model.parallel.name} (même tonique, armure à 3 crans de distance).`,
          `À l’opposé du cercle : ${tonicLabel(tonics(sel + 6)[ring], N)} ${ring === 'maj' ? 'majeur' : 'mineur'}, la tonalité la plus éloignée (à un triton), avec seulement 2 notes en commun.`,
        ])),
    ].filter(Boolean));
  }

  // ---------- Affichage ----------

  function update() {
    remember('circle.i', sel);
    remember('circle.ring', ring);
    remember('circle.expert', expert);
    remember('circle.layers', layers);
    remember('circle.analysis', analysis);
    const { maj, min } = tonics(sel, useAlt);
    const t = ring === 'maj' ? maj : min;
    const sc = ring === 'maj' ? MAJOR : MINOR;

    intro.textContent = expert
      ? 'Vue experte : armures, enharmonies, accords, modes et dominantes. Touche une case pour choisir la tonalité.'
      : 'Dehors : les gammes majeures. Dedans : leurs cousines mineures, qui ont les mêmes notes. Un cran vers la droite, et un ♯ apparaît (ou un ♭ disparaît).';
    clear(modeRow);
    if (isAdvanced()) {
      modeRow.append(segmented([{ value: false, label: '☀️ Simple' }, { value: true, label: '🎓 Vue experte' }], expert,
        (v) => { expert = v; update(); }, 'small'));
    }
    clear(controls);
    clear(circleBox);
    circleBox.classList.toggle('expert', expert);
    let model = null;
    if (expert) {
      model = expertModel(t, sc);
      const toggle = (k, label) => h('button', {
        class: 'chip' + (layers[k] ? ' on' : ''), 'aria-pressed': String(!!layers[k]),
        onclick: () => { layers = { ...layers, [k]: !layers[k] }; update(); },
      }, label);
      controls.append(
        h('div', { class: 'chips' }, toggle('sig', '♯♭ Armures'), toggle('enh', '⇄ Enharmonies')),
        segmented(ANALYSES, analysis, (v) => { analysis = v; update(); }, 'small'));
      const { cells, out } = expertCells();
      const { tags, focus } = expertTags(model);
      const sig = CIRCLE[sel].alt && useAlt ? CIRCLE[sel].alt.sig : CIRCLE[sel].sig;
      circleBox.append(renderExpertCircle({
        cells, out, tags, focus, selected: sel, ring,
        center: { title: tonicLabel(t, N) + (ring === 'min' ? (N === 'fr' ? ' m' : 'm') : ''), sub: sig === 0 ? 'aucune' : sigText(sig) },
        onSelect: (i, r) => { sel = i; ring = r; useAlt = false; update(); },
      }).el);
      legend.textContent = legendText();
    } else {
      circleBox.append(renderCircle({ notation: N, selected: sel, ring, onSelect: (i, r) => { sel = i; ring = r; useAlt = false; update(); } }).el);
      legend.textContent = '';
    }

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
    if (expert) renderSheet(model, t); else clear(sheet);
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
