// Graphics settings: quality presets, the player's saved choices and adaptive resolution.
// Read by engine.js at boot (`Q`) and changed at runtime through setGfx() from the settings menu.
// URL overrides for tests and screenshots: ?q=low|medium|high  ?time=noon  ?weather=rain
const coarse = matchMedia('(pointer:coarse)').matches;
const params = new URLSearchParams(location.search);
const KEY = 'officeblock.gfx';

export const PRESETS = {
  //       pixel ratio cap, shadow map px, shadow half-width m, soft shadows, reflection cube px (0 = sky only)
  low: { dpr: 1, shadow: 1024, reach: 20, soft: 0, cube: 32, live: false, bloom: false, detail: 0, round: 2 },
  medium: {
    dpr: 1.4,
    shadow: 1024,
    reach: 22,
    soft: 1,
    cube: 64,
    live: true,
    bloom: false,
    detail: 1,
    round: 3,
  },
  high: {
    dpr: 1.75,
    shadow: 2048,
    reach: 30,
    soft: 2,
    cube: 128,
    live: true,
    bloom: true,
    detail: 1,
    round: 4,
  },
};
export const TIMES = { auto: null, morning: 8, noon: 12.5, evening: 17.6, night: 21.5 };

const defaults = { quality: 'auto', time: 'auto', weather: 'clear', sens: 1, adaptive: true };
/** The player's choices (persisted). */
export const settings = { ...defaults };
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
  for (const k in defaults) if (typeof saved[k] === typeof defaults[k]) settings[k] = saved[k];
} catch (_) {}
if (PRESETS[params.get('q')]) {
  settings.quality = params.get('q');
  settings.adaptive = false; // a forced quality keeps its resolution (screenshots)
}
if (params.get('time') in TIMES) settings.time = params.get('time');
if (params.get('weather')) settings.weather = params.get('weather') === 'rain' ? 'rain' : 'clear';

export const qualityName = () => (PRESETS[settings.quality] ? settings.quality : coarse ? 'medium' : 'high');
/** The active preset. Its fields change in place when the quality changes. */
export const Q = { ...PRESETS[qualityName()] };

const listeners = [];
/** fn(key) runs after a setting changed */
export const onGfx = (fn) => listeners.push(fn);
export function setGfx(key, value) {
  settings[key] = value;
  if (key === 'quality') {
    Object.assign(Q, PRESETS[qualityName()]);
    res.scale = 1;
  }
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch (_) {}
  for (const fn of listeners) fn(key);
}

/** Adaptive resolution: res.scale (0.55..1) multiplies the preset's pixel ratio. */
export const res = { scale: 1, fps: 60 };
let n = 0,
  sum = 0,
  settle = 3;
/** Call once per frame with the real frame time in seconds. Returns true when the scale changed. */
export function adapt(real) {
  if (real > 0.5) return false; // tab was hidden
  n++;
  sum += real;
  if (sum < 1.2) return false;
  res.fps = n / sum;
  n = sum = 0;
  if (!settings.adaptive || settle-- > 0) return false;
  const was = res.scale;
  if (res.fps < 42) res.scale = Math.max(0.55, res.scale - (res.fps < 28 ? 0.15 : 0.08));
  else if (res.fps > 57 && res.scale < 1) res.scale = Math.min(1, res.scale + 0.04);
  if (Math.abs(was - res.scale) < 0.01) return false;
  settle = 1; // let the new resolution settle before judging it
  return true;
}
