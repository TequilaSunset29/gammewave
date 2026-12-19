import { h, clear, NOTE_COLORS } from '../dom.js';
import {
  appBar, segmented, tonicPicker, scaleButton, instrumentPanel, celebrate, onCleanup, replacePath,
  encodeTonic, decodeTonic,
} from '../ui.js';
import { settings, remember, recall, setStars, bump } from '../store.js';
import {
  getScale, defaultTonic, spellScale, chooseOctave, noteLabel, fullName, pcToNote, spell, mod, tonicPc,
  GUITAR_TUNING,
} from '../theory.js';
import { renderStaff } from '../render/staff.js';
import { PitchListener, NoteStabilizer } from '../pitch.js';
import { stopAll } from '../audio.js';

export function micScreen(root, params) {
  let tab = params[0] === 'gamme' ? 'gamme' : 'accordeur';
  const N = settings.notation;
  const listener = new PitchListener();
  let onPitch = () => {};
  let listening = false;
  onCleanup(() => listener.stop());

  root.append(appBar('Mon instrument'));
  const seg = segmented([{ value: 'accordeur', label: '🎯 Accordeur' }, { value: 'gamme', label: '🎶 Joue la gamme' }], tab, (v) => { tab = v; render(); }, 'wide');
  const micBar = h('div', { class: 'mic-bar' });
  const body = h('div');
  root.append(seg, micBar, body);

  function drawMicBar(err) {
    clear(micBar);
    if (listening) {
      micBar.append(h('span', { class: 'mic-on' }, '🎤 Le micro écoute…'),
        h('button', { class: 'btn small', onclick: () => { listener.stop(); listening = false; drawMicBar(); } }, '⏹ Arrêter'));
    } else {
      micBar.append(h('button', { class: 'btn primary big', onclick: start }, '🎤 Activer le micro'));
      if (err) micBar.append(h('p', { class: 'error' }, err));
      else micBar.append(h('p', { class: 'hint' }, 'Le son reste sur ton téléphone : rien n’est envoyé sur Internet.'));
    }
  }

  async function start() {
    stopAll();
    try {
      await listener.start((p) => onPitch(p));
      listening = true;
      drawMicBar();
    } catch (e) {
      listening = false;
      const msg = e && e.name === 'NotAllowedError'
        ? 'Le micro est bloqué. Autorise-le dans les réglages du navigateur (icône du cadenas), puis réessaie.'
        : 'Impossible d’utiliser le micro sur cet appareil.';
      drawMicBar(msg);
    }
  }

  function render() {
    replacePath('micro/' + tab);
    clear(body);
    if (tab === 'accordeur') tuner();
    else playScale();
  }

  // ----- Accordeur -----
  function tuner() {
    const big = h('div', { class: 'tuner-note' }, '–');
    const oct = h('span', { class: 'tuner-oct' });
    const needle = h('div', { class: 'needle' });
    const cents = h('div', { class: 'tuner-cents' }, ' ');
    const freq = h('div', { class: 'tuner-freq' }, ' ');
    const strings = h('div', { class: 'strings' }, GUITAR_TUNING.map((m, i) => h('span', { class: 'str', 'data-midi': m }, noteLabel(pcToNote(m % 12), N), h('small', null, String(6 - i)))));
    body.append(...[h('div', { class: 'card tuner' },
      h('div', { class: 'tuner-top' }, big, oct),
      h('div', { class: 'gauge' }, h('div', { class: 'gauge-ok' }), h('div', { class: 'gauge-mid' }), needle),
      h('div', { class: 'row between' }, h('small', null, 'trop bas'), cents, h('small', null, 'trop haut')),
      freq),
      settings.instrument === 'guitar' ? h('div', { class: 'card' }, h('div', { class: 'card-label' }, 'Cordes à vide (de la 6e à la 1re)'), strings) : null,
      h('p', { class: 'hint' }, 'Joue une seule note bien nette. Quand l’aiguille est au milieu, ta note est juste.')].filter(Boolean));
    let smooth = 0, lastSeen = 0;
    onPitch = (p) => {
      if (p.midi == null) {
        if (performance.now() - lastSeen > 900) { big.textContent = '–'; oct.textContent = ''; big.style.color = ''; }
        return;
      }
      lastSeen = performance.now();
      const n = pcToNote(mod(p.midi, 12));
      big.textContent = spell(n.letter, n.acc, N);
      big.style.color = NOTE_COLORS[n.letter];
      oct.textContent = String(Math.floor(p.midi / 12) - 1);
      smooth = smooth * 0.6 + p.cents * 0.4;
      const c = Math.round(smooth);
      needle.style.left = `${50 + Math.max(-50, Math.min(50, c))}%`;
      needle.classList.toggle('ok', Math.abs(c) <= 6);
      cents.textContent = Math.abs(c) <= 6 ? 'Juste !' : `${c > 0 ? '+' : ''}${c} cents`;
      freq.textContent = `${p.freq.toFixed(1)} Hz`;
      strings.querySelectorAll('.str').forEach((el) => el.classList.toggle('on', Number(el.dataset.midi) === p.midi));
    };
  }

  // ----- Joue la gamme : l'appli écoute et valide chaque note -----
  function playScale() {
    let scale = getScale(recall('mic.scale', 'major'));
    let tonic = decodeTonic(recall('mic.tonic')) || defaultTonic(0, scale);
    let both = recall('mic.both', false);
    const picker = tonicPicker({ tonic, scale, onChange: (t) => { tonic = t; setup(); } });
    const sbtn = scaleButton({ scale, onChange: (sc) => { scale = sc; tonic = defaultTonic(tonicPc(tonic), sc); picker.set(tonic, sc); setup(); } });
    const dir = segmented([{ value: false, label: '↗ Monter' }, { value: true, label: '↗↘ Monter et descendre' }], both, (v) => { both = v; remember('mic.both', v); setup(); }, 'small');
    const title = h('h2', { class: 'scale-title' });
    const status = h('div', { class: 'mic-status' });
    const heard = h('div', { class: 'heard' });
    const staffBox = h('div', { class: 'card staff-card' });
    let panel = null;
    const panelBox = h('div');
    body.append(h('div', { class: 'label' }, 'Note de départ'), picker.el, h('div', { class: 'label' }, 'Gamme'), sbtn.el, dir,
      title, status, heard, staffBox, panelBox);

    let notes = [], seq = [], ptr = 0, staff = null;
    const stab = new NoteStabilizer(4);

    function setup() {
      remember('mic.scale', scale.id);
      remember('mic.tonic', encodeTonic(tonic));
      notes = spellScale(tonic, scale, { octave: chooseOctave(tonic, settings.clef), withOctave: true });
      seq = notes.map((n, i) => i);
      if (both) for (let i = notes.length - 2; i >= 0; i--) seq.push(i);
      ptr = 0;
      title.textContent = `${scale.emoji} ${fullName(tonic, scale, N)}`;
      clear(staffBox);
      staff = renderStaff({ notes, clef: settings.clef, notation: N, showNames: settings.showNames });
      staffBox.append(staff.el);
      clear(panelBox);
      panel = instrumentPanel(() => ({ notes, tonicMidi: notes[0].midi, tonicPc: notes[0].pc }));
      panelBox.append(panel.el);
      paint();
    }

    function paint() {
      staff.cols.forEach((c) => c && c.classList.remove('next', 'm-good'));
      const doneIdx = new Set(seq.slice(0, ptr));
      doneIdx.forEach((i) => staff.cols[i]?.classList.add('m-good'));
      if (ptr < seq.length) {
        const n = notes[seq[ptr]];
        staff.cols[seq[ptr]]?.classList.add('next');
        status.textContent = `${ptr === 0 ? 'À toi de jouer' : 'Maintenant'} : ${noteLabel(n, N)}`;
        status.style.setProperty('--kc', NOTE_COLORS[n.letter]);
      }
    }

    onPitch = (p) => {
      const m = stab.push(p.midi);
      if (p.midi != null) {
        const n = pcToNote(mod(p.midi, 12));
        heard.textContent = `J’entends : ${spell(n.letter, n.acc, N)}`;
      }
      if (m == null || ptr >= seq.length) return;
      const exp = notes[seq[ptr]];
      if (mod(m, 12) === exp.pc) {
        panel.light(exp, 500);
        ptr++;
        paint();
        if (ptr >= seq.length) {
          status.textContent = 'Bravo !';
          setStars('micro', scale.id, 3);
          bump('micro.gammes');
          celebrate(3, `Tu as joué ${fullName(tonic, scale, N)} !`, [
            { label: '🔁 Encore', primary: true, onClick: () => setup() },
          ]);
        }
      }
    };
    setup();
  }

  drawMicBar();
  render();
}
