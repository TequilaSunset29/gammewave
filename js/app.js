// Point d'entrée : routeur par l'adresse (#/…), installation hors-ligne.
import { clear } from './dom.js';
import { runCleanups, trackNav } from './ui.js';
import { settings } from './store.js';
import { setVolume, stopAll } from './audio.js';
import { homeScreen } from './screens/home.js';
import { exploreScreen } from './screens/explore.js';
import { modesScreen } from './screens/modes.js';
import { pathsScreen, compareScreen } from './screens/paths.js';
import { circleScreen } from './screens/circle.js';
import { progressionsScreen } from './screens/progressions.js';
import { gamesScreen } from './screens/games.js';
import { micScreen } from './screens/mic.js';
import { settingsScreen } from './screens/settings.js';

const ROUTES = {
  '': homeScreen,
  decouvrir: exploreScreen,
  modes: modesScreen,
  chemins: pathsScreen,
  comparer: compareScreen,
  cercle: circleScreen,
  accords: progressionsScreen,
  jouer: gamesScreen,
  micro: micScreen,
  reglages: settingsScreen,
};

const root = document.getElementById('app');
setVolume(settings.volume);

function route() {
  runCleanups();
  stopAll();
  const path = location.hash.replace(/^#\/?/, '');
  trackNav(path);
  const [name, ...params] = path.split('/').map(decodeURIComponent);
  const screen = ROUTES[name] || homeScreen;
  clear(root);
  root.className = 'screen screen-' + (name || 'home');
  try {
    screen(root, params);
  } catch (e) {
    console.error(e);
    root.textContent = 'Oups, un problème est survenu. Reviens à l’accueil.';
  }
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();

// En local (développement), le cache hors-ligne n'est activé qu'avec ?sw dans l'adresse.
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
if ('serviceWorker' in navigator && location.protocol !== 'file:' && (!isLocal || location.search.includes('sw'))) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Service worker :', e));
  });
}
