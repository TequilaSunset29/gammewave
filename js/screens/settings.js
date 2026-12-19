import { h } from '../dom.js';
import { appBar, segmented, toast } from '../ui.js';
import { settings, setSetting, resetProgress } from '../store.js';
import { setVolume, playNote } from '../audio.js';

export const APP_VERSION = '1.1.0';

export function settingsScreen(root) {
  const row = (label, control, hint) => h('div', { class: 'set-row' },
    h('div', { class: 'set-label' }, label, hint ? h('small', null, hint) : null), control);

  const vol = h('input', { type: 'range', min: 0, max: 1, step: 0.05, value: settings.volume, 'aria-label': 'Volume' });
  vol.addEventListener('input', () => { setSetting('volume', Number(vol.value)); setVolume(Number(vol.value)); });
  vol.addEventListener('change', () => playNote(69, settings.instrument));

  root.append(appBar('Réglages'),
    h('div', { class: 'card settings' },
      row('Nom des notes', segmented([{ value: 'fr', label: 'Do Ré Mi' }, { value: 'en', label: 'C D E' }], settings.notation, (v) => setSetting('notation', v))),
      row('Instrument', segmented([{ value: 'piano', label: '🎹 Piano' }, { value: 'guitar', label: '🎸 Guitare' }], settings.instrument, (v) => setSetting('instrument', v))),
      row('Clé de la portée', segmented([{ value: 'treble', label: 'Clé de sol' }, { value: 'bass', label: 'Clé de fa' }], settings.clef, (v) => setSetting('clef', v)),
        'La guitare se lit en clé de sol.'),
      row('Noms sous la portée', segmented([{ value: true, label: 'Oui' }, { value: false, label: 'Non' }], settings.showNames, (v) => setSetting('showNames', v))),
      row('Niveau', segmented([{ value: 'kid', label: '🌱 Débutant' }, { value: 'advanced', label: '🎓 Avancé' }], settings.level, (v) => setSetting('level', v)),
        'Avancé : degrés, noms des intervalles et gammes supplémentaires.'),
      row('Volume', vol)),
    h('div', { class: 'card' },
      h('div', { class: 'card-label' }, 'Progression'),
      h('button', {
        class: 'btn danger',
        onclick: () => {
          if (confirm('Effacer toutes les étoiles ?')) { resetProgress(); toast('Progression effacée'); }
        },
      }, 'Effacer mes étoiles')),
    h('div', { class: 'card about' },
      h('div', { class: 'card-label' }, 'À propos'),
      h('p', null, `GammeWave ${APP_VERSION} : tout fonctionne sur ton téléphone, sans compte et sans Internet. Tes réglages et tes étoiles restent sur cet appareil.`),
      h('p', { class: 'hint' }, 'Pour l’installer : menu ⋮ de Chrome, puis « Ajouter à l’écran d’accueil ».')),
  );
}
