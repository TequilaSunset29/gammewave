// Réglages et progression, gardés sur le téléphone (localStorage).
const KEY = 'gammewave.v1';
const DEFAULTS = {
  notation: 'fr', instrument: 'piano', clef: 'treble', showNames: true,
  level: 'kid', volume: 0.8, guitarZone: 'low', caged: 'off',
};

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) || {};
    return { settings: { ...DEFAULTS, ...(d.settings || {}) }, stars: d.stars || {}, last: d.last || {}, stats: d.stats || {} };
  } catch {
    return { settings: { ...DEFAULTS }, stars: {}, last: {}, stats: {} };
  }
}

const data = load();
export const settings = data.settings;
const listeners = new Set();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* stockage plein ou privé */ }
}

export function setSetting(k, v) {
  data.settings[k] = v;
  save();
  listeners.forEach((f) => f(k, v));
}

export function onSettingChange(f) {
  listeners.add(f);
  return () => listeners.delete(f);
}

export const isAdvanced = () => data.settings.level === 'advanced';

export function getStars(game, level) {
  return data.stars[game]?.[level] || 0;
}

export function setStars(game, level, n) {
  data.stars[game] = data.stars[game] || {};
  const best = Math.max(n, data.stars[game][level] || 0);
  data.stars[game][level] = best;
  save();
  return best;
}

export function totalStars() {
  return Object.values(data.stars).reduce((t, g) => t + Object.values(g).reduce((a, b) => a + b, 0), 0);
}

export function bump(stat) {
  data.stats[stat] = (data.stats[stat] || 0) + 1;
  save();
  return data.stats[stat];
}

export function getStat(stat) {
  return data.stats[stat] || 0;
}

export function remember(key, value) {
  data.last[key] = value;
  save();
}

export function recall(key, fallback) {
  return data.last[key] ?? fallback;
}

export function resetProgress() {
  data.stars = {};
  data.stats = {};
  save();
}
