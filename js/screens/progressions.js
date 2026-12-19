// Écran « Les accords » : construire une progression avec l'arbre vivant.
import { h, clear } from '../dom.js';
import { appBar, tonicPicker, segmented, toast, celebrate, onCleanup, encodeTonic, decodeTonic } from '../ui.js';
import { settings, setSetting, remember, recall, isAdvanced } from '../store.js';
import { getScale, defaultTonic, tonicPc, noteLabel } from '../theory.js';
import { playChord, playNote } from '../audio.js';
import {
  DEFS, FN, CLASSICS, makeChord, chordLabel, nextChords, withTarget, linkText, describeChord,
  chordMidis, chordFingering, keyName,
} from '../progressions.js';
import { renderChordTree } from '../render/chordtree.js';
import { renderChordDiagram } from '../render/chorddiagram.js';
import { renderKeyboard } from '../render/keyboard.js';

const MAX = 16;
const home = (mode) => (mode === 'maj' ? 'I' : 'i');

export function progressionsScreen(root) {
  const N = settings.notation;
  const advanced = isAdvanced();
  let mode = recall('prog.mode', 'maj') === 'min' ? 'min' : 'maj';
  const scaleOf = () => getScale(mode === 'maj' ? 'major' : 'natural_minor');
  let tonic = decodeTonic(recall('prog.tonic')) || defaultTonic(mode === 'maj' ? 0 : 9, scaleOf());
  let chain = recall('prog.chain', null);
  if (!Array.isArray(chain) || !chain.length || !chain.every((id) => DEFS[id])) chain = [home(mode)];
  let cursor = chain.length - 1;
  let selected = null;
  let classic = null; // { def }
  let sevenths = advanced && recall('prog.7', false);
  let tempo = recall('prog.tempo', 90);
  let arp = recall('prog.arp', false);
  let playing = false, playIdx = 0, timers = [];

  const key = () => ({ tonic, mode });
  const chord = (id) => makeChord(id, key());

  root.append(appBar('Les accords'));
  const intro = h('p', { class: 'intro' }, 'Touche un cercle pour l’écouter, touche-le encore pour l’ajouter. Les traits épais sont les chemins les plus courants.');
  const picker = tonicPicker({ tonic, scale: scaleOf(), onChange: (t) => { tonic = t; save(); render(); } });
  const modeSeg = segmented([{ value: 'maj', label: '☀️ Majeur' }, { value: 'min', label: '🌙 Mineur' }], mode, (v) => setMode(v));
  const opts = h('div', { class: 'row wrap prog-opts' });
  const banner = h('div', { class: 'prog-banner' });
  const treeBox = h('div', { class: 'ctree-box' });
  const legend = h('div', { class: 'ct-legend' }, Object.values(FN).map((f) => h('span', { style: { '--fc': f.color } }, f.name)));
  const say = h('p', { class: 'ct-say' });
  const addRow = h('div', { class: 'row center' });
  const fingBox = h('div', { class: 'card prog-fing' });
  const chainBox = h('div', { class: 'chain' });
  const playRow = h('div', { class: 'row wrap center chain-ctl' });
  root.append(
    intro,
    h('section', { class: 'controls' }, h('div', { class: 'label' }, 'Tonalité'), picker.el, modeSeg, opts),
    banner, treeBox, legend, say, addRow,
    h('div', { class: 'label' }, 'Ma progression'), chainBox, playRow, fingBox,
  );

  function save() {
    remember('prog.mode', mode);
    remember('prog.tonic', encodeTonic(tonic));
    if (!classic) remember('prog.chain', chain);
  }

  function setMode(v) {
    if (v === mode) return;
    mode = v;
    tonic = defaultTonic(tonicPc(tonic), scaleOf());
    picker.set(tonic, scaleOf());
    chain = [home(mode)];
    cursor = 0;
    selected = null;
    classic = null;
    save();
    render();
  }

  // ---------- Son ----------
  function sound(c, { strong = true } = {}) {
    if (settings.instrument === 'guitar') {
      const f = chordFingering(c);
      const midis = f.notes.filter(Boolean).map((n) => n.midi);
      playChord(midis, 'guitar', { arp: true, step: arp ? 0.11 : 0.028, duration: strong ? 1.6 : 1 });
    } else {
      const m = chordMidis(c, 55);
      playChord([m[0] - 12, ...m], 'piano', { arp, step: 0.12, duration: strong ? 1.5 : 1 });
    }
  }

  function startLoop() {
    stopLoop();
    playing = true;
    playIdx = 0;
    tick();
    renderControls();
  }
  function stopLoop() {
    playing = false;
    timers.forEach(clearTimeout);
    timers = [];
  }
  function tick() {
    if (!playing) return;
    const i = playIdx % chain.length;
    cursor = i;
    selected = null;
    const c = chord(chain[i]);
    const beat = 60 / tempo;
    if (arp) {
      const m = settings.instrument === 'guitar' ? chordFingering(c).notes.filter(Boolean).map((n) => n.midi) : chordMidis(c, 55);
      const pattern = settings.instrument === 'guitar' ? [0, m.length - 3, m.length - 2, m.length - 1] : [0, 1, 2, m.length > 3 ? 3 : 1];
      if (settings.instrument !== 'guitar') playNote(m[0] - 12, 'piano', { duration: beat * 2, velocity: 0.7 });
      pattern.forEach((k, j) => timers.push(setTimeout(() => playing && playNote(m[Math.max(0, k)], settings.instrument, { duration: beat * 1.2, velocity: 0.72 }), j * beat * 500)));
    } else {
      sound(c, { strong: false });
    }
    render({ fromLoop: true });
    playIdx++;
    timers.push(setTimeout(tick, beat * 2000));
  }
  onCleanup(stopLoop);

  // ---------- Actions ----------
  function pick(o) {
    const id = o.chord.id;
    if (classic) {
      const target = classic.def.seq[chain.length];
      sound(o.chord);
      if (id !== target) { selected = id; render(); toast('Écoute… ce n’est pas celui-là. Cherche le cercle qui brille ✨'); return; }
      add(id);
      return;
    }
    if (selected === id) { add(id); return; }
    selected = id;
    sound(o.chord);
    render();
  }

  function add(id) {
    if (!classic && cursor + 1 >= MAX) { toast(`Le collier est plein (${MAX} perles)`); return; }
    if (playing) stopLoop();
    tree.slide(id, () => {
      chain = chain.slice(0, cursor + 1).concat(id);
      cursor = chain.length - 1;
      selected = null;
      save();
      render();
      if (classic && chain.length === classic.def.seq.length) finishClassic();
    });
  }

  function finishClassic() {
    celebrate(3, `Bravo ! Tu as joué « ${classic.def.name} » en ${keyName(key(), N)}.`, [
      { label: '▶ Écouter en boucle', primary: true, onClick: startLoop },
      { label: 'Créer librement', onClick: () => { classic = null; save(); render(); } },
    ]);
  }

  function startClassic(def) {
    stopLoop();
    if (def.mode !== mode) {
      mode = def.mode;
      tonic = defaultTonic(tonicPc(tonic), scaleOf());
      picker.set(tonic, scaleOf());
      modeSeg.querySelectorAll('.seg-btn').forEach((b, i) => b.classList.toggle('on', (i === 0) === (mode === 'maj')));
    }
    classic = { def };
    chain = [def.seq[0]];
    cursor = 0;
    selected = null;
    sound(chord(def.seq[0]));
    remember('prog.mode', mode);
    render();
  }

  function openClassics() {
    const back = h('div', { class: 'sheet-back' });
    const close = () => back.remove();
    back.addEventListener('click', (e) => { if (e.target === back) close(); });
    const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Grands classiques' },
      h('div', { class: 'sheet-head' }, h('h2', null, '📚 Grands classiques'), h('button', { class: 'icon-btn', 'aria-label': 'Fermer', onclick: close }, '✕')),
      h('p', { class: 'intro' }, 'Suis le cercle qui brille pour rejouer une progression célèbre. Elle sera jouée dans la tonalité choisie.'),
      h('div', { class: 'cards' }, CLASSICS.map((def) => {
        const k = { tonic: def.mode === mode ? tonic : defaultTonic(tonicPc(tonic), getScale(def.mode === 'maj' ? 'major' : 'natural_minor')), mode: def.mode };
        return h('button', { class: 'card classic-card', onclick: () => { close(); startClassic(def); } },
          h('b', null, def.name),
          h('span', { class: 'classic-seq' }, def.seq.slice(0, 4).map((id) => DEFS[id].label).join(' – ') + (def.seq.length > 4 ? ' …' : '')),
          h('span', { class: 'classic-names' }, def.seq.slice(0, 4).map((id) => chordLabel(makeChord(id, k), N)).join(' – ') + (def.seq.length > 4 ? ' …' : '')),
          h('small', null, def.about));
      })));
    back.append(sheet);
    document.body.append(back);
    onCleanup(close);
  }

  // ---------- Affichage ----------
  let tree = null;

  function renderOpts() {
    clear(opts);
    opts.append(h('button', { class: 'chip big', onclick: openClassics }, '📚 Classiques'));
    if (advanced) {
      opts.append(h('button', {
        class: 'chip big' + (sevenths ? ' on' : ''), 'aria-pressed': String(sevenths),
        onclick: () => { sevenths = !sevenths; remember('prog.7', sevenths); renderOpts(); render(); },
      }, '7️⃣ Accords de 7e'));
    }
  }

  function renderBanner() {
    clear(banner);
    if (!classic) { banner.hidden = true; return; }
    banner.hidden = false;
    const seq = classic.def.seq;
    banner.append(
      h('div', { class: 'row between' }, h('b', null, `📚 ${classic.def.name}`),
        h('button', { class: 'btn small', onclick: () => { classic = null; chain = [chain[chain.length - 1]]; cursor = 0; save(); render(); } }, 'Quitter')),
      h('div', { class: 'ghost-beads' }, seq.map((id, i) => h('span', {
        class: 'gbead' + (i < chain.length ? ' done' : '') + (i === chain.length ? ' next' : ''),
        style: { '--fc': FN[DEFS[id].fn].color },
      }, i < chain.length ? chordLabel(chord(id), N) : DEFS[id].label))));
  }

  function renderControls() {
    clear(playRow);
    const tempoIn = h('input', { type: 'range', min: 60, max: 140, step: 5, value: tempo, 'aria-label': 'Tempo' });
    const tempoLbl = h('span', { class: 'tempo-lbl' }, `${tempo} ♩/min`);
    tempoIn.addEventListener('input', () => { tempo = Number(tempoIn.value); tempoLbl.textContent = `${tempo} ♩/min`; remember('prog.tempo', tempo); });
    playRow.append(
      h('button', { class: 'btn primary', onclick: () => (playing ? (stopLoop(), renderControls(), render()) : startLoop()) }, playing ? '⏸ Pause' : '▶ En boucle'),
      h('button', { class: 'btn small', 'aria-label': 'Annuler le dernier accord', onclick: undo }, '↶'),
      h('button', { class: 'btn small', 'aria-label': 'Tout effacer', onclick: wipe }, '🗑'),
      h('div', { class: 'tempo' }, '🐢', tempoIn, '🐇', tempoLbl),
      segmented([{ value: false, label: 'Plaqué' }, { value: true, label: 'Arpégé' }], arp, (v) => { arp = v; remember('prog.arp', v); }, 'small'),
    );
  }

  function undo() {
    if (chain.length <= 1) return;
    stopLoop();
    chain = chain.slice(0, -1);
    cursor = Math.min(cursor, chain.length - 1);
    selected = null;
    save();
    renderControls();
    render();
  }
  function wipe() {
    stopLoop();
    chain = [classic ? classic.def.seq[0] : home(mode)];
    cursor = 0;
    selected = null;
    save();
    renderControls();
    render();
  }

  function renderChain() {
    clear(chainBox);
    chain.forEach((id, i) => {
      const c = chord(id);
      if (i) chainBox.append(h('span', { class: 'chain-link' + (!classic && i > cursor ? ' after' : '') }));
      chainBox.append(h('button', {
        class: 'bead' + (i === cursor ? ' cur' : '') + (!classic && i > cursor ? ' after' : '') + (playing && i === cursor ? ' lit' : ''),
        style: { '--fc': FN[c.fn].color },
        'aria-label': `${chordLabel(c, N)}, accord ${i + 1}`,
        onclick: () => { if (playing) { stopLoop(); renderControls(); } cursor = i; selected = null; sound(c); render(); },
      }, h('b', null, chordLabel(c, N)), h('small', null, c.label)));
    });
    if (!classic && cursor < chain.length - 1) {
      chainBox.append(h('p', { class: 'chain-note' }, 'Les perles pâles seront remplacées par ton prochain choix.'));
    }
  }

  function renderFingering(c) {
    clear(fingBox);
    const names = c.notes.map((n) => noteLabel(n, N)).join(' · ');
    fingBox.append(h('div', { class: 'row between' },
      h('div', null, h('b', { class: 'fing-name' }, chordLabel(c, N)), h('div', { class: 'fing-notes' }, names)),
      segmented([{ value: 'piano', label: '🎹' }, { value: 'guitar', label: '🎸' }], settings.instrument, (v) => { setSetting('instrument', v); render(); }, 'small')));
    if (settings.instrument === 'guitar') {
      fingBox.append(h('div', { class: 'cdiag-box' }, renderChordDiagram(chordFingering(c), c, N)));
    } else {
      const m = chordMidis(c, 60);
      const notes = c.notes.map((n, k) => ({ ...n, midi: m[k], idx: k, degree: '1' }));
      const lo = m[0] - (m[0] % 12), hi = Math.max(lo + 16, m[m.length - 1] + 2);
      fingBox.append(h('div', { class: 'kbd-box' }, renderKeyboard({ notes, notation: N, lo, hi }).el));
    }
  }

  function render({ fromLoop = false } = {}) {
    const k = key();
    const cur = chord(chain[cursor]);
    const prev = cursor > 0 ? chord(chain[cursor - 1]) : null;
    const target = classic ? classic.def.seq[chain.length] : null;
    let options = nextChords(cur.id, { key: k, advanced, sevenths });
    if (classic && target && cursor === chain.length - 1) options = withTarget(options, target, cur.id, k);
    if (classic && !target) options = [];
    tree = renderChordTree({
      current: cur, previous: prev, options, selected, hint: classic && cursor === chain.length - 1 ? target : null, N,
      onPick: pick, onCenter: () => sound(cur),
    });
    clear(treeBox).append(tree.el);
    if (fromLoop) tree.el.classList.add('quiet');

    const sel = options.find((o) => o.chord.id === selected);
    if (sel) say.textContent = sel.text;
    else if (prev) say.textContent = linkText(prev, cur, mode);
    else say.textContent = describeChord(cur, mode);
    if (classic && !target) say.textContent = '🎉 Progression complète ! Écoute-la en boucle.';

    clear(addRow);
    if (sel && !classic) {
      addRow.append(h('button', { class: 'btn primary big', onclick: () => add(sel.chord.id) }, `✓ Ajouter ${chordLabel(sel.chord, N)}`));
    }
    renderBanner();
    renderChain();
    renderFingering(sel ? sel.chord : cur);
  }

  renderOpts();
  renderControls();
  render();
}
