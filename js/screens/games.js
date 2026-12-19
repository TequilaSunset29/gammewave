import { h, clear, shuffle, pick } from '../dom.js';
import {
  appBar, go, instrumentPanel, celebrate, toast, starsText, onCleanup, playMidi, linesBox, comparison,
} from '../ui.js';
import { settings, isAdvanced, getStars, setStars } from '../store.js';
import {
  getScale, defaultTonic, spellScale, chooseOctave, noteLabel, fullName, diffScales, neighbours,
  MODE_LADDER, mod, stepText, SCALES,
} from '../theory.js';
import { renderStaff } from '../render/staff.js';
import { playSequence, playNote, stopAll, chime } from '../audio.js';

// ---------- Niveaux ----------

const mk = (ids, pcs) => ids.flatMap((id) => pcs.map((pc) => ({ scale: getScale(id), tonic: defaultTonic(pc, getScale(id)) })));
const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

const LEVELS = [
  { name: 'Niveau 1', desc: 'Majeures faciles', items: () => mk(['major'], [0, 7, 5, 2]) },
  { name: 'Niveau 2', desc: 'Toutes les majeures', items: () => mk(['major'], ALL) },
  { name: 'Niveau 3', desc: 'Les mineures', items: () => mk(['natural_minor', 'harmonic_minor', 'melodic_minor'], [9, 4, 2, 11, 7, 0, 5]) },
  { name: 'Niveau 4', desc: 'Les modes', items: () => mk(['dorian', 'phrygian', 'lydian', 'mixolydian', 'locrian'], [0, 2, 4, 5, 7, 9]) },
  { name: 'Niveau 5', desc: 'Pentatoniques et blues', items: () => mk(['pent_major', 'pent_minor', 'blues'], [0, 2, 4, 5, 7, 9]) },
];

const EAR_LEVELS = [
  { name: 'Niveau 1', desc: 'Majeure ou mineure ?', choices: ['major', 'natural_minor'] },
  { name: 'Niveau 2', desc: 'Majeure, naturelle ou harmonique ?', choices: ['major', 'natural_minor', 'harmonic_minor'] },
  { name: 'Niveau 3', desc: 'Les trois mineures', choices: ['natural_minor', 'harmonic_minor', 'melodic_minor'] },
  { name: 'Niveau 4', desc: 'Les modes', choices: ['lydian', 'major', 'mixolydian', 'dorian', 'natural_minor', 'phrygian'], asMode: true },
  { name: 'Niveau 5', desc: 'Pentatoniques, blues et autres', choices: ['pent_major', 'pent_minor', 'blues', 'whole_tone', 'chromatic'] },
];

const ladderPairs = MODE_LADDER.slice(1).map((id, i) => [MODE_LADDER[i], id]);
function allNeighbourPairs() {
  const ids = SCALES.filter((sc) => ['base', 'modes'].includes(sc.group)).map((sc) => sc.id);
  const t = defaultTonic(0);
  const out = [];
  for (const id of ids) for (const n of neighbours(t, getScale(id))) if (ids.includes(n.scale.id)) out.push([id, n.scale.id]);
  return out;
}
const CHANGE_LEVELS = [
  { name: 'Niveau 1', desc: 'Majeure et mineures', pairs: () => [['major', 'melodic_minor'], ['melodic_minor', 'harmonic_minor'], ['harmonic_minor', 'natural_minor']] },
  { name: 'Niveau 2', desc: 'Les modes voisins', pairs: () => ladderPairs },
  { name: 'Niveau 3', desc: 'Toutes les voisines', pairs: allNeighbourPairs },
];

const BRAVO = ['Bravo !', 'Super !', 'Génial !', 'Parfait !', 'Bien joué !', 'Excellent !'];

// ---------- Les jeux ----------

export const GAMES = [
  { id: 'complete', emoji: '🧩', title: 'Complète la gamme', desc: 'Une note a disparu : laquelle ?', levels: LEVELS, round: roundComplete },
  { id: 'intrus', emoji: '🕵️', title: 'L’intrus', desc: 'Une note s’est trompée. Trouve-la !', levels: LEVELS, round: roundIntrus },
  { id: 'oreille', emoji: '👂', title: 'À l’oreille', desc: 'Écoute et devine la gamme.', levels: EAR_LEVELS, round: roundEar },
  { id: 'construis', emoji: '🏗️', title: 'Construis la gamme', desc: 'Joue les notes dans l’ordre sur ton instrument.', levels: LEVELS, round: roundBuild, rounds: 5 },
  { id: 'change', emoji: '🔀', title: 'Quelle note a changé ?', desc: 'Deux gammes, une seule différence.', levels: CHANGE_LEVELS, round: roundChange, rounds: 6 },
];

export function gamesScreen(root, params) {
  const game = GAMES.find((g) => g.id === params[0]);
  if (game && params[1] != null && game.levels[Number(params[1])]) return playGame(root, game, Number(params[1]));
  if (game) return levelsScreen(root, game);
  root.append(appBar('Jouer'),
    h('p', { class: 'intro' }, 'Gagne jusqu’à 3 étoiles à chaque niveau. Moins tu te trompes, plus tu en gagnes !'),
    h('div', { class: 'cards' }, GAMES.map((g) => {
      const got = g.levels.reduce((t, _, i) => t + getStars(g.id, i), 0);
      return h('button', { class: 'path-card', onclick: () => go('jouer/' + g.id) },
        h('span', { class: 'emoji big' }, g.emoji),
        h('span', { class: 'grow' }, h('b', null, g.title), h('small', null, g.desc)),
        h('span', { class: 'mini-stars' }, `★ ${got}/${g.levels.length * 3}`));
    })));
}

function levelsScreen(root, game) {
  root.append(appBar(`${game.emoji} ${game.title}`), h('p', { class: 'intro' }, game.desc),
    h('div', { class: 'cards' }, game.levels.map((lv, i) => h('button', { class: 'level-card', onclick: () => go(`jouer/${game.id}/${i}`) },
      h('span', { class: 'grow' }, h('b', null, lv.name), h('small', null, lv.desc)),
      h('span', { class: 'lvl-stars' + (getStars(game.id, i) ? ' got' : '') }, starsText(getStars(game.id, i)))))));
}

function playGame(root, game, li) {
  const level = game.levels[li];
  const total = game.rounds || 8;
  root.append(appBar(`${game.emoji} ${game.title}`));
  const dots = h('div', { class: 'dots', 'aria-label': 'Progression' }, Array.from({ length: total }, () => h('span')));
  const area = h('div', { class: 'game-area' });
  root.append(h('div', { class: 'game-head' }, `${level.name} · ${level.desc}`), dots, area);
  let i = 0, errors = 0, alive = true;
  onCleanup(() => { alive = false; });

  const next = () => {
    if (!alive) return;
    if (i >= total) return finish();
    stopAll();
    clear(area);
    let first = true, done = false;
    dots.children[i].classList.add('cur');
    game.round(area, level, {
      wrong() {
        if (done) return;
        chime(false);
        if (first) { errors++; first = false; }
      },
      right({ delay = 1300, sound = true } = {}) {
        if (done) return;
        done = true;
        if (sound) chime(true);
        toast(pick(BRAVO), 'good');
        const d = dots.children[i];
        d.classList.remove('cur');
        d.classList.add(first ? 'ok' : 'meh');
        i++;
        setTimeout(next, delay);
      },
    });
  };

  const finish = () => {
    const stars = errors === 0 ? 3 : errors <= 2 ? 2 : 1;
    const best = setStars(game.id, li, stars);
    const msg = stars === 3 ? 'Sans faute, champion !' : stars === 2 ? 'Très bien ! Encore un effort pour 3 étoiles.' : 'C’est en s’entraînant qu’on progresse !';
    const buttons = [{ label: '🔁 Rejouer', onClick: () => window.dispatchEvent(new HashChangeEvent('hashchange')) }];
    if (game.levels[li + 1]) buttons.push({ label: 'Niveau suivant ▶', primary: true, onClick: () => go(`jouer/${game.id}/${li + 1}`) });
    buttons.push({ label: 'Retour', onClick: () => go('jouer/' + game.id) });
    celebrate(stars, `${msg}${best > stars ? ` (Ton record : ${starsText(best)})` : ''}`, buttons);
  };
  next();
}

const staffOpts = () => ({ clef: settings.clef, notation: settings.notation, showNames: true, showDegrees: false });
const scaleNotes = (it) => spellScale(it.tonic, it.scale, { octave: chooseOctave(it.tonic, settings.clef), withOctave: true });
const qTitle = (it) => h('h2', { class: 'q-title' }, `${it.scale.emoji} ${fullName(it.tonic, it.scale, settings.notation)}`);

function shake(el) {
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake', 'bad');
}

// 🧩 Complète la gamme
function roundComplete(area, level, ctx) {
  const it = pick(level.items());
  const notes = scaleNotes(it);
  const k = 1 + Math.floor(Math.random() * (notes.length - 2));
  const target = notes[k];
  const box = h('div', { class: 'card staff-card' });
  const draw = (reveal) => {
    clear(box);
    box.append(renderStaff({ ...staffOpts(), notes: notes.map((n, i) => (i === k ? { ...n, mark: reveal ? 'good' : 'question' } : n)) }).el);
  };
  draw(false);
  // Leurres : même lettre ou lettres voisines, en évitant les notes déjà visibles sur la portée.
  const pcOf = (c) => mod([0, 2, 4, 5, 7, 9, 11][c.letter] + c.acc, 12);
  const inScale = new Set(notes.map((n) => n.pc));
  const rare = (c) => (c.acc === 1 && [2, 6].includes(c.letter)) || (c.acc === -1 && [0, 3].includes(c.letter)); // Mi♯ Si♯ Do♭ Fa♭
  const cands = [];
  const seenPc = new Set([target.pc]);
  for (const d of [0, -1, 1]) for (const acc of [-1, 0, 1]) {
    const c = { letter: mod(target.letter + d, 7), acc };
    if (seenPc.has(pcOf(c)) || (rare(c) && !rare(target))) continue;
    seenPc.add(pcOf(c));
    cands.push(c);
  }
  const fresh = cands.filter((c) => !inScale.has(pcOf(c)));
  const same = shuffle(fresh.filter((c) => c.letter === target.letter));
  const rest = shuffle([...fresh.filter((c) => c.letter !== target.letter), ...same.slice(1)]);
  const pool = [...same.slice(0, 1), ...rest, ...shuffle(cands.filter((c) => inScale.has(pcOf(c))))];
  const opts = shuffle([target, ...pool.slice(0, 3)]);
  area.append(qTitle(it), h('p', { class: 'q-sub' }, 'Quelle note manque ?'), box,
    h('div', { class: 'answers' }, opts.map((o) => {
      const b = h('button', { class: 'answer', style: { '--kc': `var(--n${o.letter})` } }, noteLabel(o, settings.notation));
      b.addEventListener('click', () => {
        if (o === target) {
          b.classList.add('good');
          draw(true);
          playSequence(notes.map((n) => playMidi(n.midi)), { instrument: settings.instrument, interval: 0.28 });
          ctx.right({ delay: 2600, sound: false });
        } else { shake(b); ctx.wrong(); }
      });
      return b;
    })));
}

// 🕵️ L'intrus
function roundIntrus(area, level, ctx) {
  let it, notes, k, wrongNote;
  for (let tries = 0; tries < 30 && !wrongNote; tries++) {
    it = pick(level.items());
    notes = scaleNotes(it);
    k = 1 + Math.floor(Math.random() * (notes.length - 2));
    const n = notes[k];
    const pcs = new Set(notes.map((x) => x.pc));
    const options = shuffle([-1, 1]).map((d) => n.acc + d).filter((a) => Math.abs(a) <= 1 && !pcs.has(mod(n.pc + a - n.acc, 12)));
    if (options.length) {
      const acc = options[0];
      wrongNote = { ...n, acc, midi: n.midi + acc - n.acc, pc: mod(n.pc + acc - n.acc, 12) };
    }
  }
  const shown = notes.map((n, i) => (i === k ? wrongNote : n));
  const box = h('div', { class: 'card staff-card' });
  let solved = false;
  const draw = (reveal) => {
    clear(box);
    const st = renderStaff({
      ...staffOpts(),
      notes: reveal ? notes.map((n, i) => (i === k ? { ...n, mark: 'good' } : n)) : shown,
      onNote: reveal ? null : (i) => answer(i),
    });
    box.append(st.el);
  };
  const chips = h('div', { class: 'answers' });
  const answer = (i, btn) => {
    if (solved) return;
    if (i === k) {
      solved = true;
      draw(true);
      chips.children[k]?.classList.add('good');
      msg.textContent = `C’était ${noteLabel(wrongNote, settings.notation)}, au lieu de ${noteLabel(notes[k], settings.notation)} !`;
      playSequence(notes.map((n) => playMidi(n.midi)), { instrument: settings.instrument, interval: 0.28 });
      ctx.right({ delay: 3000, sound: false });
    } else {
      if (btn) shake(btn);
      else if (chips.children[i]) shake(chips.children[i]);
      ctx.wrong();
    }
  };
  shown.slice(0, -1).forEach((n, i) => {
    const b = h('button', { class: 'answer', style: { '--kc': `var(--n${n.letter})` } }, noteLabel(n, settings.notation));
    b.addEventListener('click', () => answer(i, b));
    chips.append(b);
  });
  const msg = h('p', { class: 'q-msg' });
  draw(false);
  area.append(qTitle(it), h('p', { class: 'q-sub' }, 'Une note n’est pas à sa place. Touche-la !'), box, chips,
    h('div', { class: 'row center' }, h('button', {
      class: 'btn small',
      onclick: () => playSequence(shown.map((n) => playMidi(n.midi)), { instrument: settings.instrument }),
    }, '▶ Écouter cette gamme')), msg);
}

// 👂 À l'oreille
function roundEar(area, level, ctx) {
  const id = pick(level.choices);
  const sc = getScale(id);
  const t = defaultTonic(Math.floor(Math.random() * 12), sc);
  const notes = spellScale(t, sc, { octave: chooseOctave(t, 'treble'), withOctave: true });
  const seq = [...notes, ...notes.slice(0, -1).reverse()].map((n) => playMidi(n.midi));
  const listen = () => playSequence(seq, { instrument: settings.instrument, interval: 0.36 });
  const msg = h('p', { class: 'q-msg' });
  area.append(h('h2', { class: 'q-title' }, '👂 Quelle gamme entends-tu ?'),
    h('div', { class: 'row center' }, h('button', { class: 'btn primary big', onclick: listen }, '🔁 Réécouter')),
    h('div', { class: 'answers col' }, level.choices.map((cid) => {
      const c = getScale(cid);
      const label = level.asMode && c.modeName ? `${c.modeName} (${c.name.toLowerCase()})` : level.asMode ? c.name : c.name;
      const b = h('button', { class: 'answer wide' }, h('span', { class: 'emoji' }, c.emoji), h('span', { class: 'grow' }, label), h('small', null, c.mood));
      b.addEventListener('click', () => {
        if (cid === id) {
          b.classList.add('good');
          msg.textContent = `C’était ${fullName(t, sc, settings.notation, { asMode: level.asMode })}.`;
          ctx.right({ delay: 1800 });
        } else { shake(b); ctx.wrong(); }
      });
      return b;
    })), msg);
  setTimeout(listen, 350);
}

// 🏗️ Construis la gamme
function roundBuild(area, level, ctx) {
  const it = pick(level.items());
  const notes = scaleNotes(it);
  let ptr = 1, misses = 0;
  const placed = [notes[0]];
  const box = h('div', { class: 'card staff-card' });
  const hint = h('p', { class: 'q-msg' });
  const drawStaff = () => {
    clear(box);
    box.append(renderStaff({ ...staffOpts(), notes: placed, slots: notes.length }).el);
  };
  const panel = instrumentPanel(() => ({
    notes: placed, tonicMidi: notes[0].midi, tonicPc: notes[0].pc,
    lo: notes[0].midi, hi: notes[notes.length - 1].midi, showDegrees: false,
  }), {
    onTap: (t) => {
      if (ptr >= notes.length) return;
      const exp = notes[ptr];
      playNote(t.guitar ? t.midi : t.midi, settings.instrument);
      if (t.pc === exp.pc) {
        placed.push(exp);
        ptr++;
        misses = 0;
        hint.textContent = '';
        drawStaff();
        panel.render();
        if (ptr === notes.length) {
          setTimeout(() => playSequence(notes.map((n) => playMidi(n.midi)), { instrument: settings.instrument, interval: 0.3 }), 300);
          ctx.right({ delay: 3200 });
        }
      } else {
        misses++;
        if (t.guitar) panel.api.flashAt(t.str, t.fret, 'bad');
        else panel.api.flash(t.midi, 'bad');
        ctx.wrong();
        if (misses >= 2) {
          const prev = notes[ptr - 1];
          hint.textContent = `Indice : après ${noteLabel(prev, settings.notation)}, il faut monter de ${stepText(exp.midi - prev.midi)} ton.`;
        }
      }
    },
  });
  drawStaff();
  area.append(qTitle(it), h('p', { class: 'q-sub' }, `Joue les notes une par une en montant. La maison (${noteLabel(notes[0], settings.notation)}) est déjà là.`),
    box, hint, panel.el);
}

// 🔀 Quelle note a changé ?
function roundChange(area, level, ctx) {
  let [aId, bId] = pick(level.pairs());
  if (Math.random() < 0.5) [aId, bId] = [bId, aId];
  const A = getScale(aId), B = getScale(bId);
  const t = defaultTonic(pick([0, 2, 4, 5, 7, 9]), A);
  const oct = chooseOctave(t, settings.clef);
  const a = spellScale(t, A, { octave: oct, withOctave: true });
  const b = spellScale(t, B, { octave: oct, withOctave: true });
  const d = diffScales(a.slice(0, -1), b.slice(0, -1));
  const ch = d.changed[0];
  const aBox = h('div', { class: 'card staff-card' });
  aBox.append(renderStaff({ ...staffOpts(), notes: a }).el);
  const bBox = h('div', { class: 'card staff-card hidden-box' });
  const msg = h('div');
  let revealed = false;
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    const cmp = comparison(a.slice(0, -1), b.slice(0, -1), b);
    const markOf = new Map(cmp.marks.map(([n, m]) => [n.idx, m]));
    clear(bBox);
    bBox.classList.remove('hidden-box');
    bBox.append(h('div', { class: 'card-label' }, `${B.emoji} ${fullName(t, B, settings.notation, { asMode: level === CHANGE_LEVELS[1] })}`),
      renderStaff({ ...staffOpts(), notes: b.map((n) => ({ ...n, mark: markOf.get(n.idx) || null })) }).el);
  };
  const listen = () => playSequence([...a.map((n) => playMidi(n.midi)), null, null, ...b.map((n) => playMidi(n.midi))], { instrument: settings.instrument, interval: 0.33 });
  area.append(h('h2', { class: 'q-title' }, 'Quelle note a changé ?'),
    h('p', { class: 'q-sub' }, `On part de ${fullName(t, A, settings.notation, { asMode: level === CHANGE_LEVELS[1] })}, puis une note change.`),
    aBox,
    h('div', { class: 'row center wrap' },
      h('button', { class: 'btn primary', onclick: listen }, '🔁 Écouter les deux'),
      h('button', { class: 'btn small', onclick: () => { if (!revealed) { ctx.wrong(); reveal(); } } }, '👀 Montre-moi')),
    h('div', { class: 'answers' }, a.slice(1, -1).map((n) => {
      const btn = h('button', { class: 'answer', style: { '--kc': `var(--n${n.letter})` } }, noteLabel(n, settings.notation));
      btn.addEventListener('click', () => {
        if (n.letter === ch.from.letter) {
          btn.classList.add('good');
          reveal();
          clear(msg);
          msg.append(linesBox([`${noteLabel(ch.from, settings.notation)} → ${noteLabel(ch.to, settings.notation)} : on arrive en ${fullName(t, B, settings.notation)} !`]));
          ctx.right({ delay: 3200 });
        } else { shake(btn); ctx.wrong(); }
      });
      return btn;
    })),
    msg, bBox);
  setTimeout(listen, 350);
}
