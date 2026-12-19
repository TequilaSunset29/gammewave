// Composants partagés entre les écrans.
import { h, clear, NOTE_COLORS } from './dom.js';
import { settings, setSetting, isAdvanced } from './store.js';
import {
  GROUPS, SCALES, scaleTitle, defaultTonic, enharmonicTonic, tonicLabel, tonicPc, mod,
  diffScales, describeDiff, cagedParent, cagedPosition, cagedBox, CAGED_SHAPES,
} from './theory.js';
import { renderKeyboard } from './render/keyboard.js';
import { renderGuitar } from './render/guitar.js';
import { renderStaff } from './render/staff.js';
import { renderStairs } from './render/stairs.js';
import { playSequence, playNote, soundingMidi } from './audio.js';

// ---------- Navigation et nettoyage ----------

const cleanups = [];
export function onCleanup(fn) { cleanups.push(fn); }
export function runCleanups() {
  while (cleanups.length) {
    try { cleanups.pop()(); } catch (e) { console.warn(e); }
  }
}

let stack = [];
try { stack = JSON.parse(sessionStorage.getItem('navstack') || '[]'); } catch { stack = []; }
const saveStack = () => { try { sessionStorage.setItem('navstack', JSON.stringify(stack)); } catch { /* rien */ } };

export function trackNav(path) {
  if (stack.length > 1 && stack[stack.length - 2] === path) stack.pop();
  else if (stack[stack.length - 1] !== path) stack.push(path);
  saveStack();
}

export function go(path) { location.hash = '#/' + path; }

export function goBack() {
  if (stack.length > 1) history.back();
  else { stack = []; saveStack(); location.replace('#/'); }
}

// Met à jour l'adresse sans créer d'étape dans l'historique.
export function replacePath(path) {
  history.replaceState(null, '', '#/' + path);
  stack[stack.length - 1] = path;
  saveStack();
}

export const encodeTonic = (t) => `${t.letter}_${t.acc}`;
export function decodeTonic(str) {
  const m = /^([0-6])_(-?[0-2])$/.exec(str || '');
  return m ? { letter: Number(m[1]), acc: Number(m[2]) } : null;
}

// ---------- Éléments simples ----------

export function appBar(title, { back = true, right = null } = {}) {
  return h('header', { class: 'appbar' },
    back ? h('button', { class: 'icon-btn', 'aria-label': 'Retour', onclick: goBack }, '‹') : h('span', { class: 'icon-spacer' }),
    h('h1', null, title),
    right || h('span', { class: 'icon-spacer' }));
}

export function segmented(options, value, onChange, cls = '') {
  const el = h('div', { class: 'seg ' + cls, role: 'tablist' });
  for (const o of options) {
    const b = h('button', { class: 'seg-btn' + (o.value === value ? ' on' : ''), role: 'tab', 'aria-selected': String(o.value === value) }, o.label);
    b.addEventListener('click', () => {
      el.querySelectorAll('.seg-btn').forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
      b.classList.add('on');
      b.setAttribute('aria-selected', 'true');
      onChange(o.value);
    });
    el.append(b);
  }
  return el;
}

export function toast(msg, cls = '') {
  const t = h('div', { class: 'toast ' + cls, role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add('out'), 1500);
  setTimeout(() => t.remove(), 2000);
}

export function starsText(n, max = 3) {
  return '★'.repeat(n) + '☆'.repeat(Math.max(0, max - n));
}

export function celebrate(stars, message, buttons = []) {
  const back = h('div', { class: 'sheet-back center' });
  const card = h('div', { class: 'celebrate', role: 'dialog' },
    h('div', { class: 'stars-big' }, [1, 2, 3].map((i) => h('span', { class: 'star' + (i <= stars ? ' on' : ''), style: { animationDelay: i * 0.2 + 's' } }, '★'))),
    h('p', { class: 'cele-msg' }, message),
    h('div', { class: 'row center wrap' }, buttons.map((b) => h('button', {
      class: 'btn' + (b.primary ? ' primary' : ''),
      onclick: () => { back.remove(); b.onClick(); },
    }, b.label))));
  back.append(card);
  document.body.append(back);
  onCleanup(() => back.remove());
}

// ---------- Choix de la note de départ ----------

export function tonicPicker({ tonic, scale, onChange }) {
  const el = h('div', { class: 'tonic-picker' });
  const whites = [0, 2, 4, 5, 7, 9, 11];
  const blacks = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5]];
  const render = () => {
    clear(el);
    const sel = tonicPc(tonic);
    const keys = h('div', { class: 'tp-keys' });
    const make = (pc, cls, style) => {
      const t = pc === sel ? tonic : defaultTonic(pc, scale);
      return h('button', {
        class: cls + (pc === sel ? ' on' : ''), style: { ...style, '--kc': NOTE_COLORS[t.letter] },
        'aria-pressed': String(pc === sel),
        onclick: () => { tonic = defaultTonic(pc, scale); onChange(tonic); render(); },
      }, tonicLabel(t, settings.notation));
    };
    whites.forEach((pc) => keys.append(make(pc, 'tp-w', {})));
    blacks.forEach(([pc, wi]) => keys.append(make(pc, 'tp-b', { left: `calc(${((wi + 1) * 100) / 7}% - 6.5%)` })));
    el.append(keys);
    const enh = enharmonicTonic(tonic);
    if (enh) {
      el.append(h('button', {
        class: 'chip enh',
        onclick: () => { tonic = enh; onChange(tonic); render(); },
      }, `⇄ Écrire plutôt ${tonicLabel(enh, settings.notation)}`));
    }
  };
  render();
  return { el, set(t, sc) { tonic = t; if (sc) scale = sc; render(); } };
}

// ---------- Choix de la gamme ----------

export function openScaleSheet({ current, filter = null, title = 'Choisis une gamme', asMode = false, onPick }) {
  const back = h('div', { class: 'sheet-back' });
  const close = () => back.remove();
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': title },
    h('div', { class: 'sheet-head' }, h('h2', null, title), h('button', { class: 'icon-btn', 'aria-label': 'Fermer', onclick: close }, '✕')));
  for (const g of GROUPS) {
    if (g.advanced && !isAdvanced()) continue;
    const items = SCALES.filter((sc) => sc.group === g.id && (!filter || filter(sc)));
    if (!items.length) continue;
    sheet.append(h('h3', null, g.name), h('div', { class: 'chips' }, items.map((sc) => h('button', {
      class: 'chip big' + (sc.id === current ? ' on' : ''),
      onclick: () => { close(); onPick(sc); },
    }, h('span', { class: 'emoji' }, sc.emoji), scaleTitle(sc, { asMode })))));
  }
  back.append(sheet);
  document.body.append(back);
  onCleanup(close);
}

export function scaleButton({ scale, onChange, filter = null, title, asMode = false }) {
  const btn = h('button', { class: 'scale-btn' });
  const update = () => {
    clear(btn);
    btn.append(h('span', { class: 'emoji' }, scale.emoji), h('span', { class: 'grow' }, scaleTitle(scale, { asMode })), h('span', { class: 'caret' }, '▾'));
  };
  btn.addEventListener('click', () => openScaleSheet({
    current: scale.id, filter, title, asMode,
    onPick: (sc) => { scale = sc; update(); onChange(sc); },
  }));
  update();
  return { el: btn, set(sc) { scale = sc; update(); } };
}

// ---------- Piano ou guitare ----------

export function instrumentPanel(getProps, { onTap = null, showSwitch = true } = {}) {
  const el = h('div', { class: 'inst-panel' });
  const bar = h('div', { class: 'inst-bar' });
  const view = h('div', { class: 'inst-view' });
  el.append(bar, view);
  let api = null;

  function render() {
    clear(bar);
    clear(view);
    const p = getProps();
    const isG = settings.instrument === 'guitar';
    const portrait = window.innerWidth < window.innerHeight;
    if (showSwitch) {
      bar.append(segmented([{ value: 'piano', label: '🎹 Piano' }, { value: 'guitar', label: '🎸 Guitare' }],
        settings.instrument, (v) => { setSetting('instrument', v); render(); }, 'small'));
    }
    const parent = isG && !onTap ? cagedParent(p.notes || []) : null;
    const cagedOn = parent !== null && settings.caged !== 'off';
    if (isG && portrait && !cagedOn) {
      bar.append(segmented([{ value: 'low', label: 'Cases 0–7' }, { value: 'high', label: '5–12' }],
        settings.guitarZone, (v) => { setSetting('guitarZone', v); render(); }, 'small'));
    }
    let caged = null, caption = null;
    if (parent !== null) {
      const opts = [{ value: 'off', label: 'Libre' }, ...CAGED_SHAPES.map((x) => ({ value: x.id, label: x.id })), { value: 'all', label: 'Tout' }];
      bar.append(h('div', { class: 'caged-row' }, h('span', { class: 'caged-t' }, 'CAGED'),
        segmented(opts, settings.caged, (v) => { setSetting('caged', v); render(); }, 'small caged-seg')));
      if (cagedOn) {
        const N = settings.notation;
        const parentName = tonicLabel(defaultTonic(parent), N) + ' majeur';
        const tPc = p.tonicPc ?? p.notes[0].pc;
        const own = parent === tPc && !(p.notes || []).some((n) => n.degree === 'b3');
        const via = own ? '' : `Cette gamme emprunte les formes de ${parentName} (mêmes notes, ou presque). `;
        const openName = (id) => tonicLabel(defaultTonic({ C: 0, A: 9, G: 7, E: 4, D: 2 }[id]), N);
        if (settings.caged === 'all') {
          const all = CAGED_SHAPES.map((x) => cagedPosition(x.id, parent));
          const again = all.filter((q) => q.hi + 12 <= 15).map((q) => cagedPosition(q.id, parent, 12));
          caged = { all: [...all, ...again].sort((x, y) => x.lo - y.lo) };
          caption = `${via}Les 5 formes s’enchaînent le long du manche, dans l’ordre C → A → G → E → D, et ça recommence 12 cases plus haut.`;
        } else {
          const pos = cagedPosition(settings.caged, parent);
          caged = { one: pos, box: cagedBox(pos, [...new Set(p.notes.map((n) => n.pc))]) };
          const strName = ['6e corde', '5e corde', '4e corde'][pos.root[0]];
          caption = `${via}Forme ${pos.id} : l’accord de ${parentName} a la même forme que l’accord de ${openName(pos.id)} joué à vide (notes entourées). `
            + `Sa fondamentale est sur la ${strName}, case ${pos.root[1]}. Des cases ${Math.max(0, pos.lo)} à ${pos.hi}, toute la gamme est sous la main.`;
        }
      }
    }
    const common = {
      notes: p.notes || [], ghosts: p.ghosts || [], notation: settings.notation,
      showDegrees: isAdvanced() && p.showDegrees !== false,
    };
    if (isG) {
      api = renderGuitar({
        ...common, zone: settings.guitarZone, tonicPc: p.tonicPc, caged,
        marks: new Map((p.marks || []).map(([n, m]) => [n.pc, m])),
        onTap: (t) => {
          if (onTap) onTap({ ...t, guitar: true });
          else { playNote(t.midi, 'guitar'); api.flashAt(t.str, t.fret, 'tap'); }
        },
      });
    } else {
      api = renderKeyboard({
        ...common, tonicMidi: p.tonicMidi, lo: p.lo, hi: p.hi,
        marks: new Map((p.marks || []).map(([n, m]) => [n.midi, m])),
        onKey: (m) => {
          if (onTap) onTap({ midi: m, pc: mod(m, 12), guitar: false });
          else { playNote(m, 'piano'); api.light(m); }
        },
      });
    }
    view.className = 'inst-view ' + (isG ? 'is-guitar' + (api.vertical ? ' vertical' : '') : 'is-piano');
    view.append(api.el);
    if (caption) view.append(h('p', { class: 'caged-cap' }, caption));
  }

  render();
  let lastPortrait = window.innerWidth < window.innerHeight;
  const onResize = () => {
    const p = window.innerWidth < window.innerHeight;
    if (p !== lastPortrait && settings.instrument === 'guitar') { lastPortrait = p; render(); }
    lastPortrait = p;
  };
  window.addEventListener('resize', onResize);
  onCleanup(() => window.removeEventListener('resize', onResize));

  return {
    el,
    render,
    light(note, ms) {
      if (!api) return;
      if (settings.instrument === 'guitar') api.light(note.pc, ms);
      else api.light(note.midi, ms);
    },
    get api() { return api; },
  };
}

export const playMidi = (midi) => soundingMidi(midi, settings.instrument, settings.clef);

// ---------- Gamme affichée : instrument + portée + escalier, lecture synchronisée ----------

export function scaleDisplay({ stairs = true } = {}) {
  const el = h('div', { class: 'scale-display' });
  const staffBox = h('div', { class: 'card staff-card' });
  const stairsBox = stairs ? h('div', { class: 'card stairs-card' }) : null;
  let st = { notes: [], ghosts: [], marks: [], staffGhosts: [], keySig: null };
  let staffApi = null, stairsApi = null, colOf = [];
  const inst = instrumentPanel(() => ({
    notes: st.notes, ghosts: st.ghosts, marks: st.marks, tonicMidi: st.notes[0]?.midi, tonicPc: st.notes[0]?.pc,
  }));
  el.append(inst.el, staffBox);
  if (stairsBox) el.append(stairsBox);

  function update(next) {
    st = { ghosts: [], marks: [], staffGhosts: [], keySig: null, ...next };
    const markOf = new Map(st.marks.map(([n, m]) => [n.idx, m]));
    const entries = st.notes.map((n) => ({ ...n, mark: markOf.get(n.idx) || null, _i: n.idx }));
    const ghosts = st.staffGhosts.map((g) => ({ ...g, mark: 'ghost', _i: -1 }));
    const all = [...entries, ...ghosts].sort((a, b) => a.midi - b.midi || a.step - b.step);
    colOf = [];
    all.forEach((e, k) => { if (e._i >= 0) colOf[e._i] = k; });
    clear(staffBox);
    staffApi = renderStaff({
      notes: all, clef: settings.clef, notation: settings.notation, showNames: settings.showNames,
      showDegrees: isAdvanced(), keySig: st.keySig,
      onNote: (k) => {
        const e = all[k];
        if (!e || e.mark === 'ghost') return;
        playNote(playMidi(e.midi), settings.instrument);
        staffApi.light(k);
        inst.light(e);
      },
    });
    staffBox.append(staffApi.el);
    if (stairsBox) {
      clear(stairsBox);
      stairsApi = renderStairs({
        notes: st.notes,
        marks: new Map(st.marks.map(([n]) => [n.idx, 'changed'])),
        onStep: (i) => { const n = st.notes[i]; playNote(playMidi(n.midi), settings.instrument); lightNote(i); },
      });
      stairsBox.append(
        h('div', { class: 'card-label' }, 'L’escalier : ', h('b', { class: 'c-tone' }, '1'), ' = un ton, ', h('b', { class: 'c-semi' }, '½'), ' = un demi-ton'),
        stairsApi.el);
    }
    inst.render();
  }

  function lightNote(i, ms) {
    const n = st.notes[i];
    if (!n) return;
    inst.light(n, ms);
    staffApi?.light(colOf[i], ms);
    stairsApi?.light(i, ms);
  }

  function play(mode = 'updown', { onEnd, descNotes } = {}) {
    const n = st.notes.length;
    const seq = [];
    if (mode === 'up' || mode === 'updown') for (let i = 0; i < n; i++) seq.push({ i, note: st.notes[i] });
    if (mode === 'down' || mode === 'updown') {
      for (let i = mode === 'updown' ? n - 2 : n - 1; i >= 0; i--) seq.push({ i, note: descNotes ? descNotes[i] : st.notes[i] });
    }
    playSequence(seq.map((x) => playMidi(x.note.midi)), {
      instrument: settings.instrument,
      onStep: (k) => {
        const x = seq[k];
        if (x.note.midi !== st.notes[x.i].midi) inst.light(x.note);
        else lightNote(x.i);
      },
      onEnd,
    });
  }

  return { el, update, play, lightNote, inst, get staff() { return staffApi; } };
}

// Repères visuels pour passer de la gamme A à la gamme B (listes sur une octave).
export function comparison(a, b, bDisplay) {
  const d = diffScales(a, b);
  const findB = (n) => bDisplay.filter((x) => x.letter === n.letter && x.acc === n.acc);
  const marks = [];
  const ghosts = [];
  for (const c of d.changed) {
    for (const x of findB(c.to)) {
      marks.push([x, c.dir < 0 ? 'down' : 'up']);
      ghosts.push({ ...c.from, midi: x.midi - (c.to.acc - c.from.acc), step: x.step });
    }
  }
  for (const n of d.added) for (const x of findB(n)) marks.push([x, 'added']);
  const staffGhosts = d.sameTonic ? d.removed : [];
  if (d.sameTonic) ghosts.push(...d.removed);
  const lines = describeDiff(d, a, b, settings.notation, isAdvanced());
  return { diff: d, marks, ghosts, staffGhosts, lines };
}

export function linesBox(lines, cls = '') {
  return h('div', { class: 'explain ' + cls }, lines.map((l) => h('p', null, l)));
}
