// Tests du noyau musical : node tests/theory.test.mjs
import assert from 'node:assert/strict';
import {
  SCALES, getScale, spellScale, noteLabel, defaultTonic, diffScales, describeDiff, neighbours,
  relatives, keySignature, CIRCLE, chooseOctave, MODE_LADDER, stepSizes, enharmonicTonic,
} from '../js/theory.js';

let passed = 0;
const test = (name, fn) => {
  try { fn(); passed++; } catch (e) { console.error('ÉCHEC :', name, '\n ', e.message); process.exitCode = 1; }
};
const names = (tonicPc, id, notation = 'en') => {
  const sc = getScale(id);
  return spellScale(defaultTonic(tonicPc, sc), sc).map((n) => noteLabel(n, notation)).join(' ');
};

test('Do majeur', () => assert.equal(names(0, 'major', 'fr'), 'Do Ré Mi Fa Sol La Si'));
test('Fa majeur a un si bémol', () => assert.equal(names(5, 'major'), 'F G A B♭ C D E'));
test('Ré♭ majeur', () => assert.equal(names(1, 'major'), 'D♭ E♭ F G♭ A♭ B♭ C'));
test('Fa♯ majeur', () => assert.equal(names(6, 'major'), 'F♯ G♯ A♯ B C♯ D♯ E♯'));
test('Do♯ mineur', () => assert.equal(names(1, 'natural_minor'), 'C♯ D♯ E F♯ G♯ A B'));
test('Ré mineur harmonique', () => assert.equal(names(2, 'harmonic_minor'), 'D E F G A B♭ C♯'));
test('Sol♯ mineur harmonique (double dièse)', () => assert.equal(names(8, 'harmonic_minor'), 'G♯ A♯ B C♯ D♯ E F♯♯'));
test('La mineur mélodique', () => assert.equal(names(9, 'melodic_minor'), 'A B C D E F♯ G♯'));
test('Ré dorien', () => assert.equal(names(2, 'dorian'), 'D E F G A B C'));
test('Mi phrygien', () => assert.equal(names(4, 'phrygian'), 'E F G A B C D'));
test('Do blues', () => assert.equal(names(0, 'blues'), 'C E♭ F G♭ G B♭'));
test('La pentatonique mineure', () => assert.equal(names(9, 'pent_minor'), 'A C D E G'));
test('Do par tons', () => assert.equal(names(0, 'whole_tone'), 'C D E F♯ G♯ B♭'));

test('Aucune triple altération, octaves cohérentes', () => {
  for (const sc of SCALES) for (let pc = 0; pc < 12; pc++) {
    const t = defaultTonic(pc, sc);
    for (const tt of [t, enharmonicTonic(t)].filter(Boolean)) {
      const notes = spellScale(tt, sc, { withOctave: true });
      for (const n of notes) assert.ok(Math.abs(n.acc) <= 2, `${sc.id} ${pc} : ${n.acc}`);
      assert.equal(notes.at(-1).midi - notes[0].midi, 12);
      for (let i = 1; i < notes.length; i++) assert.ok(notes[i].midi > notes[i - 1].midi, `${sc.id} monte`);
    }
  }
});

test('Escalier de la majeure : 1 1 ½ 1 1 1 ½', () => {
  const st = stepSizes(spellScale(defaultTonic(0), getScale('major'), { withOctave: true }));
  assert.deepEqual(st, [2, 2, 1, 2, 2, 2, 1]);
});

test('Chemin des mineures : une note à la fois', () => {
  const t = defaultTonic(0);
  const seq = ['major', 'melodic_minor', 'harmonic_minor', 'natural_minor'].map((id) => spellScale(t, getScale(id)));
  const expected = [['E', 'E♭'], ['A', 'A♭'], ['B', 'B♭']];
  for (let i = 1; i < seq.length; i++) {
    const d = diffScales(seq[i - 1], seq[i]);
    assert.equal(d.count, 1);
    assert.deepEqual([noteLabel(d.changed[0].from, 'en'), noteLabel(d.changed[0].to, 'en')], expected[i - 1]);
  }
});

test('Échelle de lumière : chaque marche baisse une seule note', () => {
  for (let pc = 0; pc < 12; pc++) {
    const t = defaultTonic(pc);
    for (let i = 1; i < MODE_LADDER.length; i++) {
      const d = diffScales(spellScale(t, getScale(MODE_LADDER[i - 1])), spellScale(t, getScale(MODE_LADDER[i])));
      assert.equal(d.count, 1, `${pc} ${MODE_LADDER[i]}`);
      assert.equal(d.changed[0].dir, -1);
    }
  }
});

test('Pentatonique et blues', () => {
  const t = defaultTonic(0);
  const d1 = diffScales(spellScale(t, getScale('major')), spellScale(t, getScale('pent_major')));
  assert.deepEqual(d1.removed.map((n) => noteLabel(n, 'en')), ['F', 'B']);
  const d2 = diffScales(spellScale(t, getScale('pent_minor')), spellScale(t, getScale('blues')));
  assert.deepEqual(d2.added.map((n) => noteLabel(n, 'en')), ['G♭']);
});

test('Relatives : Do majeur et La mineur', () => {
  const rel = relatives(defaultTonic(0), getScale('major'));
  assert.ok(rel.some((r) => r.scale.id === 'natural_minor' && noteLabel(r.tonic, 'en') === 'A'));
  assert.ok(rel.some((r) => r.scale.id === 'dorian' && noteLabel(r.tonic, 'en') === 'D'));
  const a = spellScale(defaultTonic(0), getScale('major'));
  const b = spellScale({ letter: 5, acc: 0 }, getScale('natural_minor'));
  assert.match(describeDiff(diffScales(a, b), a, b, 'fr')[0], /mêmes notes/);
});

test('Voisines de la majeure', () => {
  const ids = neighbours(defaultTonic(0), getScale('major')).map((n) => n.scale.id).sort();
  assert.deepEqual(ids, ['lydian', 'melodic_minor', 'mixolydian']);
});

test('Quintes : Do → Sol, Fa devient Fa♯', () => {
  const a = spellScale(defaultTonic(0), getScale('major'));
  const b = spellScale(defaultTonic(7), getScale('major'));
  const d = diffScales(a, b);
  assert.equal(d.changed.length, 1);
  assert.equal(describeDiff(d, a, b, 'fr')[1], 'Fa → Fa♯ : cette note monte d’un demi-ton.');
});

test('Armures du cercle', () => {
  for (const c of CIRCLE) {
    const sig = keySignature(spellScale(c.maj, getScale('major')));
    assert.equal(sig.type * sig.count + 0, c.sig, noteLabel(c.maj, 'en'));
    const sigMin = keySignature(spellScale(c.min, getScale('natural_minor')));
    assert.equal(sigMin.type * sigMin.count + 0, c.sig);
  }
});

test('Octave choisie pour la portée', () => {
  assert.equal(chooseOctave({ letter: 0, acc: 0 }, 'treble'), 4);
  assert.equal(chooseOctave({ letter: 4, acc: 0 }, 'treble'), 4);
  assert.equal(chooseOctave({ letter: 0, acc: 0 }, 'bass'), 3);
});

console.log(`${passed} tests réussis`);
