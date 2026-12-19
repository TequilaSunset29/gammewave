// Tests du tour des quintes : node tests/tour.test.mjs
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {} };
const { tourSteps } = await import('../js/screens/paths.js');
const { tonicLabel, spellScale, getScale, keySignature } = await import('../js/theory.js');

const names = (dir, kind) => tourSteps(dir, kind).map((s) => tonicLabel(s.tonic, 'en')).join(' ');
assert.equal(names('up', 'maj'), 'C G D A E B F♯ C♯ D♭');
assert.equal(names('down', 'maj'), 'C F B♭ E♭ A♭ D♭ G♭ C♭ B');
assert.equal(names('up', 'min'), 'A E B F♯ C♯ G♯ D♯ A♯ B♭');
assert.equal(names('down', 'min'), 'A D G C F B♭ E♭ A♭ G♯');

// Chaque pas ajoute exactement une altération, de 0 à 7.
for (const dir of ['up', 'down']) for (const kind of ['maj', 'min']) {
  const steps = tourSteps(dir, kind).slice(0, 8);
  steps.forEach((st, k) => {
    const sig = keySignature(spellScale(st.tonic, getScale(st.s), { withOctave: true }));
    assert.equal(sig.count, k, `${dir} ${kind} pas ${k}`);
    if (k) assert.equal(sig.type, dir === 'up' ? 1 : -1);
  });
}
console.log('Tour des quintes : tests réussis');
