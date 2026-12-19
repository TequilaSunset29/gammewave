// Noyau musical : notes, orthographe des gammes, modes, comparaisons.
// Module pur (sans DOM) : testable avec Node.

export const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const MAJOR_SEMIS = [0, 2, 4, 5, 7, 9, 11];

export const NOTE_NAMES = {
  fr: ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'],
  en: ['C', 'D', 'E', 'F', 'G', 'A', 'B'],
};

export const mod = (n, m) => ((n % m) + m) % m;

export function accText(acc) {
  if (acc === 0) return '';
  return acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc);
}

export function spell(letter, acc, notation = 'fr') {
  return NOTE_NAMES[notation][letter] + accText(acc);
}

export function noteLabel(n, notation = 'fr') {
  return spell(n.letter, n.acc, notation);
}

export function tonicLabel(t, notation = 'fr') {
  return spell(t.letter, t.acc, notation);
}

export function tonicPc(t) {
  return mod(LETTER_PC[t.letter] + t.acc, 12);
}

export function sameTonic(a, b) {
  return a.letter === b.letter && a.acc === b.acc;
}

// ---------- Degrés ----------

export function parseDegree(label) {
  const m = /^(bb|b|##|#)?(\d+)$/.exec(label);
  if (!m) throw new Error('Degré invalide : ' + label);
  const alt = { bb: -2, b: -1, '#': 1, '##': 2 }[m[1]] || 0;
  const num = Number(m[2]);
  const semis = MAJOR_SEMIS[(num - 1) % 7] + 12 * Math.floor((num - 1) / 7) + alt;
  return { num, alt, semis, label };
}

export function degreeText(label) {
  return label.replace('bb', '♭♭').replace('##', '♯♯').replace('b', '♭').replace('#', '♯');
}

const INTERVAL_NAMES = {
  '1': 'tonique', b2: 'seconde mineure', '2': 'seconde majeure', '#2': 'seconde augmentée',
  b3: 'tierce mineure', '3': 'tierce majeure', b4: 'quarte diminuée', '4': 'quarte juste',
  '#4': 'quarte augmentée', b5: 'quinte diminuée', '5': 'quinte juste', '#5': 'quinte augmentée',
  b6: 'sixte mineure', '6': 'sixte majeure', bb7: 'septième diminuée', b7: 'septième mineure',
  '7': 'septième majeure', '8': 'octave',
};
export function intervalName(label) {
  return INTERVAL_NAMES[label] || degreeText(label);
}

export function ordinal(n) {
  return n === 1 ? '1re' : n + 'e';
}

// ---------- Catalogue des gammes ----------

export const GROUPS = [
  { id: 'base', name: 'Majeure et mineures' },
  { id: 'modes', name: 'Les modes' },
  { id: 'penta', name: 'Pentatoniques et blues' },
  { id: 'other', name: 'Autres couleurs' },
  { id: 'adv', name: 'Pour aller plus loin', advanced: true },
];

export const SCALES = [
  { id: 'major', name: 'Majeure', tonal: 'majeur', modeName: 'Ionien', alias: 'mode ionien', group: 'base',
    degrees: ['1', '2', '3', '4', '5', '6', '7'], emoji: '☀️', mood: 'joyeuse et lumineuse' },
  { id: 'natural_minor', name: 'Mineure naturelle', tonal: 'mineur naturel', modeName: 'Éolien', alias: 'mode éolien', group: 'base',
    degrees: ['1', '2', 'b3', '4', '5', 'b6', 'b7'], emoji: '🌧️', mood: 'triste et douce' },
  { id: 'harmonic_minor', name: 'Mineure harmonique', tonal: 'mineur harmonique', group: 'base',
    degrees: ['1', '2', 'b3', '4', '5', 'b6', '7'], emoji: '🐍', mood: 'dramatique, avec un parfum d’Orient' },
  { id: 'melodic_minor', name: 'Mineure mélodique', tonal: 'mineur mélodique', group: 'base',
    degrees: ['1', '2', 'b3', '4', '5', '6', '7'], desc: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
    emoji: '🎻', mood: 'élégante, entre ombre et lumière' },
  { id: 'lydian', name: 'Lydien', group: 'modes', degrees: ['1', '2', '3', '#4', '5', '6', '7'],
    emoji: '✨', mood: 'rêveuse et magique' },
  { id: 'mixolydian', name: 'Mixolydien', group: 'modes', degrees: ['1', '2', '3', '4', '5', '6', 'b7'],
    emoji: '🎸', mood: 'décontractée et rock' },
  { id: 'dorian', name: 'Dorien', group: 'modes', degrees: ['1', '2', 'b3', '4', '5', '6', 'b7'],
    emoji: '🌙', mood: 'mystérieuse mais douce' },
  { id: 'phrygian', name: 'Phrygien', group: 'modes', degrees: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'],
    emoji: '💃', mood: 'espagnole et intense' },
  { id: 'locrian', name: 'Locrien', group: 'modes', degrees: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
    emoji: '🌀', mood: 'étrange et instable' },
  { id: 'pent_major', name: 'Pentatonique majeure', tonal: 'pentatonique majeur', group: 'penta', degrees: ['1', '2', '3', '5', '6'],
    emoji: '🌸', mood: 'simple et chantante' },
  { id: 'pent_minor', name: 'Pentatonique mineure', tonal: 'pentatonique mineur', group: 'penta', degrees: ['1', 'b3', '4', '5', 'b7'],
    emoji: '🤘', mood: 'rock et bluesy' },
  { id: 'blues', name: 'Blues', group: 'penta', degrees: ['1', 'b3', '4', 'b5', '5', 'b7'],
    emoji: '🎷', mood: 'bluesy, avec une note grinçante' },
  { id: 'whole_tone', name: 'Par tons', group: 'other', degrees: ['1', '2', '3', '#4', '#5', 'b7'],
    emoji: '🫧', mood: 'flottante, comme dans un rêve' },
  { id: 'chromatic', name: 'Chromatique', group: 'other',
    degrees: ['1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7'],
    emoji: '🌈', mood: 'qui glisse demi-ton par demi-ton' },
  { id: 'phrygian_dominant', name: 'Phrygien dominant', group: 'adv', advanced: true,
    degrees: ['1', 'b2', '3', '4', '5', 'b6', 'b7'], emoji: '🐫',
    mood: 'orientale et flamenco (5e mode de la mineure harmonique)' },
  { id: 'lydian_dominant', name: 'Lydien dominant', group: 'adv', advanced: true,
    degrees: ['1', '2', '3', '#4', '5', '6', 'b7'], emoji: '🚀',
    mood: 'brillant et jazzy (4e mode de la mineure mélodique)' },
  { id: 'altered', name: 'Altérée', group: 'adv', advanced: true,
    degrees: ['1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7'], emoji: '⚡',
    mood: 'très tendue, pour le jazz (7e mode de la mineure mélodique)' },
];

export const SCALE_BY_ID = Object.fromEntries(SCALES.map((s) => [s.id, s]));
export const getScale = (id) => SCALE_BY_ID[id] || SCALE_BY_ID.major;

export function scaleTitle(scale, { asMode = false } = {}) {
  return asMode && scale.modeName ? scale.modeName : scale.name;
}

// « Ré majeur », « La mineur harmonique », « Sol dorien »…
export function fullName(tonic, scale, notation = 'fr', { asMode = false } = {}) {
  const kind = asMode && scale.modeName ? scale.modeName.toLowerCase() : scale.tonal || scale.name.toLowerCase();
  return `${tonicLabel(tonic, notation)} ${kind}`;
}

// Du plus lumineux au plus sombre : chaque marche baisse une seule note.
export const MODE_LADDER = ['lydian', 'major', 'mixolydian', 'dorian', 'natural_minor', 'phrygian', 'locrian'];
// Mode qui commence sur le degré n de la gamme majeure.
export const MODE_BY_DEGREE = ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'natural_minor', 'locrian'];

// ---------- Toniques ----------

const TONIC_OPTIONS = [
  [[0, 0]], [[0, 1], [1, -1]], [[1, 0]], [[2, -1], [1, 1]], [[2, 0]], [[3, 0]],
  [[3, 1], [4, -1]], [[4, 0]], [[5, -1], [4, 1]], [[5, 0]], [[6, -1], [5, 1]], [[6, 0]],
];
const MAJOR_PREF = { 1: [1, -1], 3: [2, -1], 6: [3, 1], 8: [5, -1], 10: [6, -1] };
const MINOR_PREF = { 1: [0, 1], 3: [2, -1], 6: [3, 1], 8: [4, 1], 10: [6, -1] };

export function isMinorish(scale) {
  return scale.degrees.includes('b3') && !scale.degrees.includes('3');
}

export function defaultTonic(pc, scale = SCALE_BY_ID.major) {
  pc = mod(pc, 12);
  const opts = TONIC_OPTIONS[pc];
  if (opts.length === 1) return { letter: opts[0][0], acc: opts[0][1] };
  const p = (isMinorish(scale) ? MINOR_PREF : MAJOR_PREF)[pc];
  return { letter: p[0], acc: p[1] };
}

export function enharmonicTonic(t) {
  const opts = TONIC_OPTIONS[tonicPc(t)];
  const other = opts.find(([l, a]) => l !== t.letter || a !== t.acc);
  return other ? { letter: other[0], acc: other[1] } : null;
}

// Octave qui centre la gamme sur la portée.
export function chooseOctave(tonic, clef = 'treble') {
  const center = clef === 'bass' ? 22 : 34; // ligne du milieu : Ré3 / Si4
  let best = 4, bestCost = Infinity;
  for (let oct = 1; oct <= 5; oct++) {
    const cost = Math.abs(oct * 7 + tonic.letter + 3.5 - center);
    if (cost <= bestCost) { bestCost = cost; best = oct; }
  }
  return best;
}

// ---------- Orthographe d'une gamme ----------

export function spellScale(tonic, scale, { octave = 4, withOctave = false, descending = false } = {}) {
  const labels = descending && scale.desc ? scale.desc : scale.degrees;
  const list = withOctave ? [...labels, '8'] : labels;
  const tonicStep = octave * 7 + tonic.letter;
  const tonicMidi = 12 * (octave + 1) + LETTER_PC[tonic.letter] + tonic.acc;
  return list.map((lab, idx) => {
    const d = parseDegree(lab);
    const step = tonicStep + d.num - 1;
    const letter = mod(step, 7);
    const oct = Math.floor(step / 7);
    const midi = tonicMidi + d.semis;
    const acc = midi - (12 * (oct + 1) + LETTER_PC[letter]);
    return { letter, acc, octave: oct, midi, pc: mod(midi, 12), step, degree: lab, num: d.num, idx };
  });
}

// Petites marches de l'escalier : écarts en demi-tons entre notes voisines.
export function stepSizes(notes) {
  const out = [];
  for (let i = 1; i < notes.length; i++) out.push(notes[i].midi - notes[i - 1].midi);
  return out;
}

export function stepText(semis) {
  return { 1: '½', 2: '1', 3: '1½', 4: '2' }[semis] ?? String(semis / 2);
}

export function pcSet(notes) {
  return [...new Set(notes.map((n) => n.pc))].sort((a, b) => a - b);
}

export function samePcSet(a, b) {
  const x = pcSet(a), y = pcSet(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

// ---------- Comparer deux gammes ----------

export function diffScales(a, b) {
  const group = (arr) => {
    const m = new Map();
    for (const n of arr) {
      if (!m.has(n.letter)) m.set(n.letter, []);
      m.get(n.letter).push(n);
    }
    return m;
  };
  const A = group(a), B = group(b);
  const changed = [], removed = [], added = [];
  for (let L = 0; L < 7; L++) {
    const as = A.get(L) || [], bs = B.get(L) || [];
    const aOnly = as.filter((x) => !bs.some((y) => y.acc === x.acc));
    const bOnly = bs.filter((y) => !as.some((x) => x.acc === y.acc));
    if (aOnly.length === 1 && bOnly.length === 1) {
      changed.push({ from: aOnly[0], to: bOnly[0], dir: Math.sign(bOnly[0].acc - aOnly[0].acc) });
    } else {
      removed.push(...aOnly);
      added.push(...bOnly);
    }
  }
  return {
    changed, removed, added,
    sameTonic: a[0].letter === b[0].letter && a[0].acc === b[0].acc,
    samePcs: samePcSet(a, b),
    count: changed.length + removed.length + added.length,
  };
}

export function describeDiff(diff, a, b, notation = 'fr', advanced = false) {
  const nm = (n) => noteLabel(n, notation);
  const lines = [];
  if (!diff.sameTonic) {
    if (diff.samePcs) {
      lines.push(`Exactement les mêmes notes ! Seule la maison change : ${nm(a[0])} → ${nm(b[0])}.`);
      return lines;
    }
    lines.push(`La maison passe de ${nm(a[0])} à ${nm(b[0])}.`);
  }
  if (diff.count === 0 && diff.sameTonic) {
    lines.push('Ces deux gammes ont exactement les mêmes notes.');
    return lines;
  }
  for (const c of diff.changed) {
    const verb = c.dir < 0 ? 'descend' : 'monte';
    const where = diff.sameTonic ? `la ${ordinal(c.from.num)} note ${verb}` : `cette note ${verb}`;
    let line = `${nm(c.from)} → ${nm(c.to)} : ${where} d’un demi-ton.`;
    if (advanced && diff.sameTonic) line += ` (${intervalName(c.from.degree)} → ${intervalName(c.to.degree)})`;
    lines.push(line);
  }
  for (const r of diff.removed) {
    lines.push(`On enlève ${nm(r)}${diff.sameTonic ? ` (la ${ordinal(r.num)} note)` : ''}.`);
  }
  for (const n of diff.added) {
    lines.push(`On ajoute ${nm(n)}${advanced && diff.sameTonic ? ` (${intervalName(n.degree)})` : ''}.`);
  }
  return lines;
}

// Gammes voisines : même tonique, une seule note change.
export function neighbours(tonic, scale, { advanced = false } = {}) {
  const base = spellScale(tonic, scale);
  const out = [];
  for (const s of SCALES) {
    if (s.id === scale.id || (s.advanced && !advanced) || s.degrees.length !== base.length) continue;
    const other = spellScale(tonic, s);
    const d = diffScales(base, other);
    if (d.count === 1 && d.changed.length === 1) out.push({ scale: s, tonic, change: d.changed[0] });
  }
  return out;
}

// Gammes cousines : mêmes notes, autre maison.
export function relatives(tonic, scale, { advanced = false } = {}) {
  const base = spellScale(tonic, scale);
  if (![5, 7].includes(base.length)) return [];
  const out = [];
  for (const n of base) {
    if (n.idx === 0) continue;
    const t = { letter: n.letter, acc: n.acc };
    for (const s of SCALES) {
      if ((s.advanced && !advanced) || s.degrees.length !== base.length) continue;
      if (samePcSet(base, spellScale(t, s))) out.push({ tonic: t, scale: s, degree: n.num });
    }
  }
  return out;
}

// ---------- Armures ----------

export const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6]; // Fa Do Sol Ré La Mi Si
export const FLAT_ORDER = [6, 2, 5, 1, 4, 0, 3]; // Si Mi La Ré Sol Do Fa

export function keySignature(notes) {
  // une lettre ne compte qu'une fois (la tonique répétée à l'octave ne double pas l'armure)
  const sharps = new Set(notes.filter((n) => n.acc > 0).map((n) => n.letter)).size;
  const flats = new Set(notes.filter((n) => n.acc < 0).map((n) => n.letter)).size;
  if (sharps) return { type: 1, count: sharps, letters: SHARP_ORDER.slice(0, sharps) };
  return { type: -1, count: flats, letters: FLAT_ORDER.slice(0, flats) };
}

// Cercle des quintes : [lettre, altération] des toniques majeures et mineures relatives.
export const CIRCLE = [
  { maj: [0, 0], min: [5, 0], sig: 0 },
  { maj: [4, 0], min: [2, 0], sig: 1 },
  { maj: [1, 0], min: [6, 0], sig: 2 },
  { maj: [5, 0], min: [3, 1], sig: 3 },
  { maj: [2, 0], min: [0, 1], sig: 4 },
  { maj: [6, 0], min: [4, 1], sig: 5 },
  { maj: [3, 1], min: [1, 1], sig: 6, alt: { maj: [4, -1], min: [2, -1], sig: -6 } },
  { maj: [1, -1], min: [6, -1], sig: -5 },
  { maj: [5, -1], min: [3, 0], sig: -4 },
  { maj: [2, -1], min: [0, 0], sig: -3 },
  { maj: [6, -1], min: [4, 0], sig: -2 },
  { maj: [3, 0], min: [1, 0], sig: -1 },
].map((c) => ({
  ...c,
  maj: { letter: c.maj[0], acc: c.maj[1] },
  min: { letter: c.min[0], acc: c.min[1] },
  alt: c.alt && { maj: { letter: c.alt.maj[0], acc: c.alt.maj[1] }, min: { letter: c.alt.min[0], acc: c.alt.min[1] }, sig: c.alt.sig },
}));

// ---------- Fréquences ----------

export const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const freqToMidi = (f) => 69 + 12 * Math.log2(f / 440);

// Guitare, accord standard (grave → aigu) : Mi2 La2 Ré3 Sol3 Si3 Mi4
export const GUITAR_TUNING = [40, 45, 50, 55, 59, 64];

// Nom d'une hauteur quelconque (accordeur) : on préfère les dièses sauf Si♭ et Mi♭.
export function pcToNote(pc) {
  const map = [[0, 0], [0, 1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [6, -1], [6, 0]];
  const [letter, acc] = map[mod(pc, 12)];
  return { letter, acc };
}

// ---------- Méthode CAGED (guitare) ----------
// Les 5 formes d'accord majeur ouvertes (C, A, G, E, D), déplacées le long du manche.
// Cordes : 0 = Mi grave … 5 = Mi aigu. null = corde non jouée. root : [corde, case] de la fondamentale dans la forme ouverte.
export const CAGED_SHAPES = [
  { id: 'C', frets: [null, 3, 2, 0, 1, 0], root: [1, 3] },
  { id: 'A', frets: [null, 0, 2, 2, 2, 0], root: [1, 0] },
  { id: 'G', frets: [3, 2, 0, 0, 0, 3], root: [0, 3] },
  { id: 'E', frets: [0, 2, 2, 1, 0, 0], root: [0, 0] },
  { id: 'D', frets: [null, null, 0, 2, 3, 2], root: [2, 0] },
];

// Tonalité majeure « parente » dont on emprunte les 5 formes : celle qui partage le plus de notes,
// en préférant la tonique elle-même, puis sa relative majeure (pour les gammes mineures).
export function cagedParent(notes) {
  const pcs = [...new Set(notes.map((n) => n.pc))];
  if (pcs.length < 5 || pcs.length > 7 || !notes.length) return null;
  const steps = stepSizes(notes.slice(0, pcs.length).concat([{ midi: notes[0].midi + 12 }]));
  if (steps.every((x) => x === 2)) return null; // gamme par tons : pas de forme
  const t = notes[0].pc;
  const minorish = notes.some((n) => n.degree === 'b3') && !notes.some((n) => n.degree === '3');
  const prefer = minorish ? [mod(t + 3, 12), t] : [t, mod(t + 3, 12)];
  let best = null, bestScore = -1;
  for (const r of [...prefer, ...Array.from({ length: 12 }, (_, i) => i)]) {
    const maj = [0, 2, 4, 5, 7, 9, 11].map((x) => mod(r + x, 12));
    const score = pcs.filter((p) => maj.includes(p)).length;
    if (score > bestScore) { best = r; bestScore = score; }
  }
  return best;
}

// Position d'une forme pour la tonalité majeure rootPc : case de base (le « sillet » déplacé),
// fenêtre de 5 cases [lo, hi] et cases de l'accord.
export function cagedPosition(shapeId, rootPc, shift = 0) {
  const sh = CAGED_SHAPES.find((x) => x.id === shapeId);
  const [rs, rf] = sh.root;
  const base = mod(rootPc - GUITAR_TUNING[rs] - rf, 12) + shift;
  const lo = base - 1, hi = base + 3;
  const chord = sh.frets.map((f, str) => (f === null ? null : [str, base + f])).filter(Boolean);
  return { id: shapeId, base, lo, hi, chord, root: [rs, base + rf] };
}

// Notes de la gamme dans la fenêtre d'une forme, chaque hauteur une seule fois
// (entre les cordes Sol et Si, la note en double est gardée sur la corde la plus aisée).
export function cagedBox(pos, scalePcs) {
  const chordKeys = new Set(pos.chord.map(([s, f]) => `${s}:${f}`));
  const cells = [];
  for (let str = 0; str < 6; str++) {
    for (let f = Math.max(0, pos.lo); f <= pos.hi; f++) {
      const midi = GUITAR_TUNING[str] + f;
      if (scalePcs.includes(mod(midi, 12))) cells.push({ str, fret: f, midi, chord: chordKeys.has(`${str}:${f}`) });
    }
  }
  const byMidi = new Map();
  for (const c of cells) {
    const other = byMidi.get(c.midi);
    if (!other) { byMidi.set(c.midi, c); continue; }
    // garder la note de l'accord, sinon la plus basse en case (moins d'extension)
    const keepNew = (c.chord && !other.chord) || (c.chord === other.chord && c.fret < other.fret);
    if (keepNew) byMidi.set(c.midi, c);
  }
  return [...byMidi.values()];
}

// ---------- Accords d'une gamme de 7 notes (pour le cercle expert) ----------

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
export const CHORD_KINDS = {
  maj: { triad: '', seventh: { 11: 'maj7', 10: '7' } },
  min: { triad: 'm', seventh: { 10: 'm7', 11: 'm(maj7)' } },
  dim: { triad: '°', seventh: { 10: 'm7♭5', 9: '°7' } },
  aug: { triad: '+', seventh: { 11: '+maj7', 10: '+7' } },
};

export function diatonicChords(notes) {
  const sc = notes.slice(0, 7);
  if (sc.length !== 7) return [];
  return sc.map((n, k) => {
    const third = sc[(k + 2) % 7], fifth = sc[(k + 4) % 7], sev = sc[(k + 6) % 7];
    const i3 = mod(third.pc - n.pc, 12), i5 = mod(fifth.pc - n.pc, 12), i7 = mod(sev.pc - n.pc, 12);
    const quality = i3 === 4 ? (i5 === 8 ? 'aug' : 'maj') : (i5 === 6 ? 'dim' : 'min');
    const r = ROMAN[k];
    const numeral = quality === 'maj' ? r : quality === 'aug' ? r + '+' : quality === 'dim' ? r.toLowerCase() + '°' : r.toLowerCase();
    return {
      degree: k + 1, root: { letter: n.letter, acc: n.acc }, pc: n.pc, quality, numeral,
      notes: [n, third, fifth], seventhNote: sev, seventh: CHORD_KINDS[quality].seventh[i7] || '7',
    };
  });
}

// Note d'une lettre donnée qui sonne pc (pour nommer dominantes et substitutions).
export function spellPc(letter, pc) {
  letter = mod(letter, 7);
  let acc = mod(pc - LETTER_PC[letter], 12);
  if (acc > 6) acc -= 12;
  return { letter, acc };
}

// Nom d'accord : « Sol 7 » en français pour les suffixes en lettres, « Sol7 »… sinon « G7 ».
export function chordName(root, suffix, N = 'fr') {
  const r = tonicLabel(root, N);
  if (!suffix) return r;
  return N === 'fr' && /^[a-z]/i.test(suffix) ? `${r} ${suffix}` : r + suffix;
}

// Case du cercle (0 = Do, 1 = Sol…) de la tonalité majeure de tonique pc.
export const circleIndex = (pc) => mod(pc * 7, 12);
