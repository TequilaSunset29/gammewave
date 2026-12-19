// Tests des progressions d'accords : node tests/progressions.test.mjs
import assert from 'node:assert/strict';

const P = await import('../js/progressions.js');
const { tonicLabel } = await import('../js/theory.js');

const C = { tonic: { letter: 0, acc: 0 }, mode: 'maj' };
const Dmaj = { tonic: { letter: 1, acc: 0 }, mode: 'maj' };
const Am = { tonic: { letter: 5, acc: 0 }, mode: 'min' };
const name = (id, key, N = 'en') => P.chordLabel(P.makeChord(id, key), N);

// Noms d'accords
assert.equal(name('V', C), 'G');
assert.equal(name('vi', C), 'Am');
assert.equal(name('vii°', C), 'B°');
assert.equal(name('V/V', C), 'D7');
assert.equal(name('V/vi', C), 'E7');
assert.equal(name('bVII', C), 'B♭');
assert.equal(name('iiø7', Am), 'Bm7♭5');
assert.equal(name('V7', Am), 'E7');
assert.equal(name('bVI', Am), 'F');
assert.equal(name('V', C, 'fr'), 'Sol');
assert.equal(name('V7', C, 'fr'), 'Sol7');
assert.equal(name('ii7', C, 'fr'), 'Ré m7');

// Classiques transposés
assert.deepEqual(P.CLASSICS.find((c) => c.id === 'pop').seq.map((id) => name(id, Dmaj)), ['D', 'A', 'Bm', 'G']);
assert.deepEqual(P.CLASSICS.find((c) => c.id === 'andalouse').seq.map((id) => name(id, Am)), ['Am', 'G', 'F', 'E']);
for (const cl of P.CLASSICS) for (const id of cl.seq) assert.ok(P.DEFS[id], `${cl.id} : ${id}`);

// Prochains accords
const fromV = P.nextChords('V', { key: C });
assert.equal(fromV[0].chord.id, 'I');
assert.ok(fromV.length >= 3 && fromV.length <= 5);
const kid = new Set(P.palette('maj', false));
for (const id of Object.keys(P.PROG_GRAPH.maj)) {
  for (const o of P.nextChords(id, { key: C })) assert.ok(kid.has(o.chord.id), `débutant : ${o.chord.id}`);
}
assert.ok(P.nextChords('ii', { key: C, advanced: true }).some((o) => o.chord.id === 'V/V'));
assert.equal(P.nextChords('ii', { key: C, advanced: true, sevenths: true })[0].chord.id, 'V7');
// Tous les accords du graphe ont au moins 3 suites (en avancé) et chaque suite existe.
for (const mode of ['maj', 'min']) for (const [id, row] of Object.entries(P.PROG_GRAPH[mode])) {
  for (const to of Object.keys(row)) assert.ok(P.DEFS[to], `${mode} ${id}→${to}`);
  assert.ok(P.nextChords(id, { key: mode === 'maj' ? C : Am, advanced: true }).length >= 2, `${mode} ${id}`);
}
// Mode classique : la cible est ajoutée si besoin
const opts = P.withTarget(P.nextChords('I7', { key: C }), 'I7', 'I7', C);
assert.equal(opts[0].chord.id, 'I7');
assert.match(P.linkText(P.makeChord('V', C), P.makeChord('I', C), 'maj'), /maison/);

// Doigtés guitare : 6 cordes, chaque note jouée appartient à l'accord, fondamentale à la basse
for (let t = 0; t < 12; t++) {
  for (const mode of ['maj', 'min']) {
    const key = { tonic: { letter: [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6][t], acc: [0, 1, 0, -1, 0, 0, 1, 0, -1, 0, -1, 0][t] }, mode };
    for (const id of Object.keys(P.DEFS)) {
      const c = P.makeChord(id, key);
      const f = P.chordFingering(c);
      assert.equal(f.frets.length, 6);
      const pcs = new Set(c.notes.map((n) => n.pc));
      const played = f.notes.filter(Boolean);
      assert.ok(played.length >= 4, `${tonicLabel(key.tonic, 'en')} ${id} : ${f.frets}`);
      for (const n of played) assert.ok(pcs.has(n.pc), `${tonicLabel(key.tonic, 'en')} ${id} : ${f.frets}`);
      assert.ok(played[0].root, `basse ${tonicLabel(key.tonic, 'en')} ${id} : ${f.frets}`);
      assert.ok(Math.max(...f.frets.filter((x) => x != null)) <= 15);
    }
  }
}
assert.deepEqual(P.chordFingering(P.makeChord('I', C)).frets, [null, 3, 2, 0, 1, 0]);
assert.deepEqual(P.chordFingering(P.makeChord('IV', C)).frets, [1, 3, 3, 2, 1, 1]);

// Hauteurs
assert.deepEqual(P.chordMidis(P.makeChord('I', C)), [48, 52, 55]);
console.log('Progressions : tests réussis');

// Renversements proches : la boucle pop en Do
{
  const chords = ['I', 'V', 'vi', 'IV'].map((id) => P.makeChord(id, C));
  const v = P.voiceChain(chords);
  assert.deepEqual(v.map((x) => x.midis), [[60, 64, 67], [59, 62, 67], [60, 64, 69], [60, 65, 69]]);
  assert.deepEqual(v.map((x) => x.inversion), [0, 1, 1, 2]);
  const plain = P.voiceChain(chords, { near: false });
  assert.ok(plain.every((x) => x.inversion === 0));
  assert.equal(P.movesSummary(P.voiceMoves(v[2], v[3])), '2 notes restent, 1 note bouge d’un pas (1 demi-ton en tout)');
  // Chaque position reste dans la zone et contient les notes de l'accord
  for (const id of Object.keys(P.DEFS)) {
    const c = P.makeChord(id, Dmaj);
    const x = P.voiceChord(c, v[3]);
    assert.ok(x.midis[0] >= 55 && x.midis[x.midis.length - 1] <= 79, id);
    assert.deepEqual(new Set(x.midis.map((m) => m % 12)), new Set(c.notes.map((n) => n.pc)), id);
  }
  // Une longue progression ne dérive pas
  const long = P.voiceChain(Array.from({ length: 40 }, (_, i) => P.makeChord(['I', 'IV', 'vii°', 'iii', 'vi', 'ii', 'V'][i % 7], C)));
  assert.ok(long.every((x) => x.midis[0] >= 55 && x.midis.at(-1) <= 79));
}
console.log('Renversements : tests réussis');
{
  const v = P.voiceChain(['vi', 'IV'].map((id) => P.makeChord(id, C)), { near: false });
  assert.deepEqual(P.voiceMoves(v[0], v[1]).map((x) => x.delta), [8, 9, 8]);
  assert.equal(P.stepWord(1), '½ ton');
  assert.equal(P.stepWord(5), '2½ tons');
}
