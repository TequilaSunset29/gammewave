// Progressions d'accords : accords d'une tonalité, « prochains accords » possibles,
// phrases d'explication, grands classiques et doigtés. Module pur (sans DOM).
import { mod, tonicPc, spellPc, tonicLabel, chordName } from './theory.js';

// ---------- Qualités d'accords ----------
// Chaque note : [écart de lettres, écart en demi-tons] depuis la fondamentale.
export const QUALITIES = {
  maj: { suffix: '', tones: [[0, 0], [2, 4], [4, 7]] },
  min: { suffix: 'm', tones: [[0, 0], [2, 3], [4, 7]] },
  dim: { suffix: '°', tones: [[0, 0], [2, 3], [4, 6]] },
  aug: { suffix: '+', tones: [[0, 0], [2, 4], [4, 8]] },
  dom7: { suffix: '7', tones: [[0, 0], [2, 4], [4, 7], [6, 10]] },
  maj7: { suffix: 'maj7', tones: [[0, 0], [2, 4], [4, 7], [6, 11]] },
  m7: { suffix: 'm7', tones: [[0, 0], [2, 3], [4, 7], [6, 10]] },
  m7b5: { suffix: 'm7♭5', tones: [[0, 0], [2, 3], [4, 6], [6, 10]] },
  dim7: { suffix: '°7', tones: [[0, 0], [2, 3], [4, 6], [6, 9]] },
};

// ---------- Accords repérés par leur chiffre romain ----------
// deg : degré (lettre) depuis la tonique ; semis : demi-tons depuis la tonique ;
// base : accord « de référence » pour le graphe ; fn : rest | lift | tension | color.
const D = (deg, semis, q, label, fn, base) => ({ deg, semis, q, label, fn, base });
export const DEFS = {
  I: D(0, 0, 'maj', 'I', 'rest'),
  Imaj7: D(0, 0, 'maj7', 'Imaj7', 'rest', 'I'),
  I7: D(0, 0, 'dom7', 'I7', 'color'),
  i: D(0, 0, 'min', 'i', 'rest'),
  i7: D(0, 0, 'm7', 'i7', 'rest', 'i'),
  ii: D(1, 2, 'min', 'ii', 'lift'),
  ii7: D(1, 2, 'm7', 'ii7', 'lift', 'ii'),
  'ii°': D(1, 2, 'dim', 'ii°', 'lift'),
  'iiø7': D(1, 2, 'm7b5', 'iiø7', 'lift', 'ii°'),
  iii: D(2, 4, 'min', 'iii', 'rest'),
  iii7: D(2, 4, 'm7', 'iii7', 'rest', 'iii'),
  bIII: D(2, 3, 'maj', '♭III', 'rest'),
  bIIImaj7: D(2, 3, 'maj7', '♭IIImaj7', 'rest', 'bIII'),
  IV: D(3, 5, 'maj', 'IV', 'lift'),
  IVmaj7: D(3, 5, 'maj7', 'IVmaj7', 'lift', 'IV'),
  IV7: D(3, 5, 'dom7', 'IV7', 'lift', 'IV'),
  iv: D(3, 5, 'min', 'iv', 'lift'),
  iv7: D(3, 5, 'm7', 'iv7', 'lift', 'iv'),
  V: D(4, 7, 'maj', 'V', 'tension'),
  V7: D(4, 7, 'dom7', 'V7', 'tension', 'V'),
  v: D(4, 7, 'min', 'v', 'tension'),
  v7: D(4, 7, 'm7', 'v7', 'tension', 'v'),
  vi: D(5, 9, 'min', 'vi', 'rest'),
  vi7: D(5, 9, 'm7', 'vi7', 'rest', 'vi'),
  bVI: D(5, 8, 'maj', '♭VI', 'lift'),
  bVImaj7: D(5, 8, 'maj7', '♭VImaj7', 'lift', 'bVI'),
  'vii°': D(6, 11, 'dim', 'vii°', 'tension'),
  'viiø7': D(6, 11, 'm7b5', 'viiø7', 'tension', 'vii°'),
  'vii°7': D(6, 11, 'dim7', 'vii°7', 'tension', 'vii°'),
  bVII: D(6, 10, 'maj', '♭VII', 'tension'),
  bVII7: D(6, 10, 'dom7', '♭VII7', 'tension', 'bVII'),
  'V/ii': D(5, 9, 'dom7', 'V7/ii', 'color'),
  'V/iii': D(6, 11, 'dom7', 'V7/iii', 'color'),
  'V/V': D(1, 2, 'dom7', 'V7/V', 'color'),
  'V/vi': D(2, 4, 'dom7', 'V7/vi', 'color'),
};
export const baseOf = (id) => DEFS[id]?.base || id;

export const FN = {
  rest: { name: 'Repos', color: '#8fe9ff' },
  lift: { name: 'Élan', color: '#ff9bd2' },
  tension: { name: 'Tension', color: '#ffc3a0' },
  color: { name: 'Prêté', color: '#c9adff' },
};

// Accords proposés selon le mode et le niveau.
const PALETTE = {
  maj: { kid: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'], adv: ['V/ii', 'V/iii', 'I7', 'V/V', 'V/vi', 'iv', 'bVI', 'bVII'] },
  min: { kid: ['i', 'ii°', 'bIII', 'iv', 'v', 'bVI', 'bVII'], adv: ['V', 'vii°'] },
};
export function palette(mode, advanced) {
  const p = PALETTE[mode];
  return advanced ? [...p.kid, ...p.adv] : [...p.kid];
}

// Version avec 7e de chaque accord (bouton « 7e » en Avancé).
const SEVENTH_OF = {
  maj: { I: 'Imaj7', ii: 'ii7', iii: 'iii7', IV: 'IVmaj7', V: 'V7', vi: 'vi7', 'vii°': 'viiø7', iv: 'iv7', bVI: 'bVImaj7', bVII: 'bVII7' },
  min: { i: 'i7', 'ii°': 'iiø7', bIII: 'bIIImaj7', iv: 'iv7', v: 'v7', bVI: 'bVImaj7', bVII: 'bVII7', V: 'V7', 'vii°': 'vii°7' },
};
export const withSeventh = (id, mode) => SEVENTH_OF[mode][id] || id;

// ---------- Le graphe des enchaînements (poids 1 = audacieux … 3 = très courant) ----------
export const PROG_GRAPH = {
  maj: {
    I: { IV: 3, V: 3, vi: 3, ii: 2, iii: 1, I7: 2, 'V/vi': 1, 'V/ii': 1, bVII: 1, bVI: 1, iv: 1 },
    ii: { V: 3, 'vii°': 1, IV: 1, 'V/V': 1 },
    iii: { vi: 3, IV: 2, ii: 1, 'V/ii': 1 },
    IV: { V: 3, I: 3, ii: 2, iv: 2, vi: 1, 'vii°': 1, bVII: 1 },
    V: { I: 3, vi: 2, IV: 1 },
    vi: { ii: 3, IV: 3, V: 2, iii: 1, 'V/V': 1 },
    'vii°': { I: 3, vi: 1, 'V/vi': 1 },
    I7: { IV: 3, V: 1 },
    'V/ii': { ii: 3, V: 1 },
    'V/iii': { iii: 3, vi: 1 },
    'V/V': { V: 3, I: 1 },
    'V/vi': { vi: 3, IV: 1 },
    iv: { I: 3, V: 2, bVII: 1 },
    bVI: { bVII: 3, V: 2, I: 1, iv: 1 },
    bVII: { I: 3, IV: 2, bVI: 1 },
  },
  min: {
    i: { iv: 3, bVI: 3, bVII: 3, V: 2, v: 2, bIII: 2, 'ii°': 1, 'vii°': 1 },
    'ii°': { V: 3, v: 3, bVII: 1, i: 1 },
    bIII: { bVI: 3, iv: 2, bVII: 2 },
    iv: { i: 3, V: 3, v: 2, bVII: 2, bVI: 1 },
    v: { i: 3, bVI: 2, iv: 1 },
    bVI: { bVII: 3, iv: 2, V: 2, bIII: 1, i: 1 },
    bVII: { bIII: 3, i: 2, bVI: 1 },
    V: { i: 3, bVI: 2 },
    'vii°': { i: 3, bIII: 1 },
  },
};

// ---------- Fabrication d'un accord dans une tonalité ----------
export function makeChord(id, key) {
  const def = DEFS[id];
  if (!def) return null;
  const tpc = tonicPc(key.tonic);
  const rootLetter = key.tonic.letter + def.deg;
  const rootPc = tpc + def.semis;
  const notes = QUALITIES[def.q].tones.map(([dl, ds]) => {
    const n = spellPc(rootLetter + dl, rootPc + ds);
    return { ...n, pc: mod(rootPc + ds, 12) };
  });
  return {
    id, base: baseOf(id), label: def.label, fn: def.fn, q: def.q,
    root: notes[0], pc: mod(rootPc, 12), notes, suffix: QUALITIES[def.q].suffix,
  };
}

export const chordLabel = (c, N = 'fr') => chordName(c.root, c.suffix, N);

// ---------- Les prochains accords possibles ----------
export function nextChords(currentId, { key, advanced = false, sevenths = false, max = 5 }) {
  const mode = key.mode;
  const allowed = new Set(palette(mode, advanced));
  const row = PROG_GRAPH[mode][baseOf(currentId)] || PROG_GRAPH[mode][mode === 'maj' ? 'I' : 'i'];
  const from = makeChord(currentId, key);
  return Object.entries(row)
    .filter(([id]) => allowed.has(id))
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([id, weight]) => {
      const chord = makeChord(sevenths && advanced ? withSeventh(id, mode) : id, key);
      return { chord, weight, text: linkText(from, chord, mode) };
    });
}

// ---------- Phrases qui expliquent un enchaînement ----------
const PAIRS = {
  maj: {
    'V>I': 'La tension se résout : on rentre à la maison 🏠',
    'IV>I': 'Cadence plagale : le doux « Amen » des chorales 🙏',
    'V>vi': 'Cadence rompue : on attendait la maison… surprise ! 🎁',
    'ii>V': 'Le duo préféré du jazz : ii prépare V, qui ramènera vers I',
    'I>V': 'On quitte la maison pour la tension : il faudra revenir',
    'I>IV': 'On s’éloigne doucement de la maison, avec de l’élan',
    'I>vi': 'vi est le cousin triste de I : deux notes en commun, couleur mineure',
    'vi>IV': 'Du mineur au majeur : la boucle préférée de la pop',
    'IV>V': 'L’élan monte d’un cran : la tension arrive',
    'vi>ii': 'On descend de quinte en quinte : vi → ii → V → I',
    'iii>vi': 'Encore une quinte qui descend : iii glisse vers vi',
    'vii°>I': 'vii° est un V sans fondamentale : il tire fort vers I',
    'iv>I': 'L’accord mineur emprunté : un retour tout doux, un peu nostalgique',
    'IV>iv': 'IV devient mineur : un frisson emprunté au mode mineur',
    'bVII>I': '♭VII → I : la cadence des guitares rock 🎸',
    'bVI>bVII': '♭VI → ♭VII : on monte, on monte… vers I !',
    'I7>IV': 'Avec sa 7e, I devient la dominante de IV : il pousse vers IV',
    'V>IV': 'V redescend vers IV sans se résoudre : très blues',
  },
  min: {
    'V>i': 'La note sensible tire vers la tonique : retour à la maison 🏠',
    'v>i': 'v mineur ramène vers i, mais sans note sensible : plus doux',
    'iv>i': 'Cadence plagale en mineur : un retour sombre et calme',
    'i>bVII': 'On descend d’un ton : couleur ancienne, très « légende »',
    'bVII>bIII': '♭VII est la dominante de ♭III : on part vers le majeur relatif',
    'bVI>bVII': '♭VI → ♭VII : on monte vers la tonique, comme une épopée',
    'bVI>V': 'La basse descend d’un demi-ton : tension maximale (cadence andalouse)',
    'ii°>V': 'ii° prépare V : la version mineure du ii → V du jazz',
    'V>bVI': 'Cadence rompue : on attendait i… et c’est ♭VI ! 🎁',
    'i>iv': 'On s’éloigne vers l’élan, en restant dans l’ombre du mineur',
  },
};
const BY_FN = {
  'rest>rest': 'On reste au calme : seule la couleur change',
  'rest>lift': 'On quitte le repos, on prend de l’élan',
  'rest>tension': 'Du calme à la tension : il faudra résoudre',
  'lift>lift': 'On continue de prendre de l’élan',
  'lift>tension': 'L’élan devient tension : la suite va vouloir se résoudre',
  'lift>rest': 'Retour au calme sans passer par la tension',
  'tension>rest': 'La tension se résout, on se pose',
  'tension>lift': 'La tension se relâche un peu, sans se poser',
  'tension>tension': 'Encore plus de tension !',
};

export function linkText(from, to, mode) {
  if (!from || !to) return '';
  const a = from.label, b = to.label;
  if (from.id === to.id) return `${a} → ${b} : on reste sur le même accord, on le laisse sonner`;
  const sec = /^V7\/(.+)$/.exec(to.label);
  if (sec) return `${b} : un accord prêté, la dominante de ${sec[1]}, pour mieux y aller`;
  const sec2 = /^V7\/(.+)$/.exec(from.label);
  if (sec2 && baseOf(to.id) === sec2[1]) return `${a} → ${b} : l’accord prêté arrive là où il pointait 🎯`;
  const pair = PAIRS[mode][`${from.base}>${to.base}`];
  const fa = from.fn === 'color' ? 'tension' : from.fn, fb = to.fn === 'color' ? 'tension' : to.fn;
  let text = pair || BY_FN[`${fa}>${fb}`] || 'Un enchaînement original';
  if (/^[A-ZÀ-Ý][a-zà-ÿ’']/.test(text)) text = text[0].toLowerCase() + text.slice(1);
  const common = commonNotes(from, to);
  return `${a} → ${b} : ${text}` + (!pair && common >= 2 ? ` (${common} notes en commun)` : '');
}

export function commonNotes(a, b) {
  const pb = new Set(b.notes.map((n) => n.pc));
  return new Set(a.notes.filter((n) => pb.has(n.pc)).map((n) => n.pc)).size;
}

export function describeChord(c, mode) {
  const role = {
    rest: 'le repos, on s’y sent bien',
    lift: 'l’élan, il nous emmène ailleurs',
    tension: 'la tension, il veut se résoudre',
    color: 'un accord prêté, une couleur venue d’ailleurs',
  }[c.fn];
  const home = (mode === 'maj' && c.base === 'I') || (mode === 'min' && c.base === 'i');
  return home ? `${c.label} : la maison 🏠. Choisis où partir !` : `${c.label} : ${role}.`;
}

// ---------- Les grands classiques (en chiffres, donc transposables) ----------
export const CLASSICS = [
  { id: 'pop', name: 'La boucle pop', mode: 'maj', seq: ['I', 'V', 'vi', 'IV'], about: 'Des centaines de chansons tournent sur ces 4 accords.' },
  { id: 'fifties', name: 'Les années 50', mode: 'maj', seq: ['I', 'vi', 'IV', 'V'], about: 'La suite des slows et du doo-wop.' },
  { id: 'emotion', name: 'La boucle émotion', mode: 'maj', seq: ['vi', 'IV', 'I', 'V'], about: 'La boucle pop, mais en partant du mineur.' },
  { id: 'parfaite', name: 'La cadence parfaite', mode: 'maj', seq: ['I', 'IV', 'V', 'I'], about: 'Maison → élan → tension → maison.' },
  { id: 'jazz', name: 'Le ii–V–I du jazz', mode: 'maj', seq: ['ii7', 'V7', 'Imaj7'], about: 'La phrase la plus jouée du jazz.' },
  { id: 'blues', name: 'Le blues 12 mesures', mode: 'maj', seq: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'], about: 'Trois accords de 7e, douze mesures.' },
  { id: 'andalouse', name: 'La cadence andalouse', mode: 'min', seq: ['i', 'bVII', 'bVI', 'V'], about: 'La basse descend marche par marche : flamenco !' },
];

// En mode classique : on garantit que l'accord attendu fait partie des choix.
export function withTarget(options, targetId, fromId, key) {
  if (!targetId) return options;
  if (options.some((o) => o.chord.id === targetId)) return options;
  const chord = makeChord(targetId, key);
  const from = makeChord(fromId, key);
  const rest = options.filter((o) => o.chord.base !== chord.base && o.chord.id !== targetId);
  const entry = { chord, weight: from && from.id === targetId ? 1 : 2, text: linkText(from, chord, key.mode) };
  return [entry, ...rest].slice(0, 5);
}

// ---------- Hauteurs pour le son et le piano ----------
export const chordMidis = (c, low = 48) => stackMidis(c.notes, low);
export function stackMidis(notes, low = 48) {
  let m = low + mod(notes[0].pc - low, 12);
  if (m > low + 6) m -= 12;
  const out = [m];
  for (const n of notes.slice(1)) {
    let x = out[out.length - 1] + mod(n.pc - out[out.length - 1], 12);
    if (x === out[out.length - 1]) x += 12;
    out.push(x);
  }
  return out;
}

// ---------- Doigtés guitare ----------
// Cordes de la grave à l'aiguë (Mi La Ré Sol Si Mi) ; null = corde non jouée.
const OPEN = {
  maj: { 0: [null, 3, 2, 0, 1, 0], 2: [null, null, 0, 2, 3, 2], 4: [0, 2, 2, 1, 0, 0], 7: [3, 2, 0, 0, 0, 3], 9: [null, 0, 2, 2, 2, 0] },
  min: { 2: [null, null, 0, 2, 3, 1], 4: [0, 2, 2, 0, 0, 0], 9: [null, 0, 2, 2, 1, 0] },
  dom7: { 0: [null, 3, 2, 3, 1, 0], 2: [null, null, 0, 2, 1, 2], 4: [0, 2, 0, 1, 0, 0], 7: [3, 2, 0, 0, 0, 1], 9: [null, 0, 2, 0, 2, 0], 11: [null, 2, 1, 2, 0, 2] },
  m7: { 2: [null, null, 0, 2, 1, 1], 4: [0, 2, 0, 0, 0, 0], 9: [null, 0, 2, 0, 1, 0] },
  maj7: { 0: [null, 3, 2, 0, 0, 0], 2: [null, null, 0, 2, 2, 2], 4: [0, 2, 1, 1, 0, 0], 5: [null, null, 3, 2, 1, 0], 7: [3, 2, 0, 0, 0, 2], 9: [null, 0, 2, 1, 2, 0] },
};
// Formes mobiles, relatives à la fondamentale sur la corde de Mi grave (E) ou de La (A).
const MOVABLE = {
  maj: { E: [0, 2, 2, 1, 0, 0], A: [null, 0, 2, 2, 2, 0] },
  min: { E: [0, 2, 2, 0, 0, 0], A: [null, 0, 2, 2, 1, 0] },
  dom7: { E: [0, 2, 0, 1, 0, 0], A: [null, 0, 2, 0, 2, 0] },
  m7: { E: [0, 2, 0, 0, 0, 0], A: [null, 0, 2, 0, 1, 0] },
  maj7: { E: [0, null, 1, 1, 0, null], A: [null, 0, 2, 1, 2, 0] },
  m7b5: { E: [0, null, 0, 0, -1, null], A: [null, 0, 1, 0, 1, null] },
  dim: { A: [null, 0, 1, 2, 1, null] },
  dim7: { E: [0, null, -1, 0, -1, null], A: [null, 0, 1, -1, 1, null] },
  aug: { A: [null, 0, -1, -2, -2, null] },
};
const TUNING = [40, 45, 50, 55, 59, 64];

export function chordFingering(c) {
  const open = OPEN[c.q]?.[c.pc];
  if (open) return finish(open, c, false);
  const shapes = MOVABLE[c.q];
  let best = null;
  for (const [s, rel] of Object.entries(shapes)) {
    const strPc = s === 'E' ? 4 : 9;
    let r = mod(c.pc - strPc, 12);
    const minRel = Math.min(...rel.filter((x) => x != null));
    if (r + minRel < 0) r += 12;
    const frets = rel.map((x) => (x == null ? null : x + r));
    const cand = { frets, r };
    if (!best || r < best.r) best = cand;
  }
  return finish(best.frets, c, best.r > 0);
}

function finish(frets, c, barreAllowed) {
  const played = frets.filter((f) => f != null);
  const lo = Math.min(...played), hi = Math.max(...played);
  const base = hi <= 4 ? 1 : lo;
  const first = frets.findIndex((f) => f != null);
  let barre = null;
  if (barreAllowed && lo > 0) {
    const from = frets.indexOf(lo);
    const last = 5 - [...frets].reverse().findIndex((f) => f != null);
    if (frets.filter((f) => f === lo).length > 1) barre = { fret: lo, from, to: last };
  }
  const notes = frets.map((f, s) => (f == null ? null : { midi: TUNING[s] + f, pc: mod(TUNING[s] + f, 12), root: mod(TUNING[s] + f, 12) === c.pc }));
  return { frets, base, barre, notes, bass: first };
}

// Nom court d'une tonalité pour l'affichage (« Do majeur »).
export const keyName = (key, N = 'fr') => `${tonicLabel(key.tonic, N)} ${key.mode === 'maj' ? 'majeur' : 'mineur'}`;

// ---------- Renversements au piano : la main bouge le moins possible ----------
export const INVERSION_NAMES = ['état fondamental', '1er renversement', '2e renversement', '3e renversement'];
export const INVERSION_SHORT = ['F', '1', '2', '3'];
const VOICE_LO = 55, VOICE_HI = 79; // de Sol3 à Sol5
const CENTER = 65;

// Écart entre deux accords : chaque note va vers la plus proche de l'autre accord.
export function voiceDistance(a, b) {
  const near = (x, list) => Math.min(...list.map((y) => Math.abs(x - y)));
  return a.reduce((t, x) => t + near(x, b), 0) + b.reduce((t, y) => t + near(y, a), 0);
}

// Toutes les positions d'un accord dans la zone de jeu (chaque renversement, chaque octave).
export function voicingCandidates(c) {
  const n = c.notes.length;
  const out = [];
  for (let k = 0; k < n; k++) {
    const order = [...c.notes.slice(k), ...c.notes.slice(0, k)];
    for (let start = VOICE_LO; start < VOICE_LO + 12; start++) {
      if (mod(start, 12) !== order[0].pc) continue;
      for (let oct = 0; ; oct += 12) {
        const fixed = [start + oct];
        for (const nn of order.slice(1)) {
          let x = fixed[fixed.length - 1] + mod(nn.pc - fixed[fixed.length - 1], 12);
          if (x === fixed[fixed.length - 1]) x += 12;
          fixed.push(x);
        }
        if (fixed[fixed.length - 1] > VOICE_HI) break;
        out.push({ midis: fixed, inversion: k });
      }
    }
  }
  return out;
}

// Position choisie : la plus proche de l'accord précédent ; sans précédent, l'état fondamental près du centre.
export function voiceChord(c, prev = null, { near = true } = {}) {
  const cands = voicingCandidates(c);
  const centerCost = (v) => Math.abs(v.midis.reduce((a, b) => a + b, 0) / v.midis.length - CENTER);
  let pool = cands;
  if (!near || !prev) pool = cands.filter((v) => v.inversion === 0);
  let best = null, bestCost = Infinity;
  for (const v of pool) {
    const cost = (near && prev ? voiceDistance(v.midis, prev.midis) * 10 : 0) + centerCost(v) + v.inversion * 0.5;
    if (cost < bestCost) { bestCost = cost; best = v; }
  }
  return { ...best, bass: 40 + mod(c.pc - 40, 12) };
}

// Positions de toute une progression, de proche en proche.
export function voiceChain(chords, { near = true } = {}) {
  const out = [];
  for (const c of chords) out.push(voiceChord(c, out[out.length - 1] || null, { near }));
  return out;
}

// Mouvement de chaque voix (sinon : la note d'avant la plus proche de chaque note nouvelle).
export function voiceMoves(prev, cur) {
  // Même nombre de notes : chaque voix garde sa place (grave → grave, aiguë → aiguë).
  if (prev.midis.length === cur.midis.length) return cur.midis.map((m, i) => ({ from: prev.midis[i], to: m, delta: m - prev.midis[i] }));
  return cur.midis.map((m) => {
    let from = prev.midis[0];
    for (const p of prev.midis) if (Math.abs(p - m) < Math.abs(from - m)) from = p;
    return { from, to: m, delta: m - from };
  });
}

export function movesSummary(moves) {
  const stay = moves.filter((x) => x.delta === 0).length;
  const step = moves.filter((x) => x.delta !== 0 && Math.abs(x.delta) <= 2).length;
  const jump = moves.length - stay - step;
  const parts = [];
  if (stay) parts.push(stay === 1 ? '1 note reste' : `${stay} notes restent`);
  if (step) parts.push(step === 1 ? '1 note bouge d’un pas' : `${step} notes bougent d’un pas`);
  if (jump) parts.push(jump === 1 ? '1 note saute' : `${jump} notes sautent`);
  const total = moves.reduce((t, x) => t + Math.abs(x.delta), 0);
  return `${parts.join(', ')} (${total} demi-ton${total > 1 ? 's' : ''} en tout)`;
}

// Déplacement en tons : « ½ ton », « 1 ton », « 1½ ton », « 2 tons ».
export function stepWord(d) {
  const n = Math.abs(d);
  if (!n) return '=';
  const whole = Math.floor(n / 2), half = n % 2 ? '½' : '';
  return `${whole || ''}${half} ton${n >= 4 ? 's' : ''}`;
}
