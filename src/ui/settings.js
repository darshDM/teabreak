// Settings panel (gear button / M): graphics, time of day, weather, look speed, controls help.
import { $ } from '../core/dom.js';
import { onGfx, qualityName, res, setGfx, settings } from '../core/gfx.js';
import { coarse } from '../core/view.js';
import { resize } from '../core/resize.js';
import { icon } from './icons.js';
import { closeMenu, dropdown } from './menu.js';

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const ROWS = [
  {
    key: 'quality',
    label: 'Graphics',
    items: () => [
      { id: 'auto', label: 'Auto', sub: `${cap(qualityName())} on this device` },
      { id: 'low', label: 'Low', sub: 'Fastest: hard shadows, simple reflections' },
      { id: 'medium', label: 'Medium', sub: 'Soft shadows, live reflections' },
      { id: 'high', label: 'High', sub: 'Sharper shadows and reflections, bloom' },
    ],
  },
  {
    key: 'time',
    label: 'Time of day',
    items: () => [
      { id: 'auto', label: 'Auto', sub: 'A full day in 12 minutes' },
      { id: 'morning', label: 'Morning' },
      { id: 'noon', label: 'Noon' },
      { id: 'evening', label: 'Evening', sub: 'Golden hour' },
      { id: 'night', label: 'Night', sub: 'Street lamps on' },
    ],
  },
  {
    key: 'weather',
    label: 'Weather',
    items: () => [
      { id: 'clear', label: 'Clear', sub: 'Clouds and a few puddles' },
      { id: 'rain', label: 'Rain', sub: 'Baarish: wet, reflective roads' },
    ],
  },
  {
    key: 'sens',
    label: 'Look speed',
    items: () =>
      [
        [0.6, 'Slow'],
        [1, 'Normal'],
        [1.4, 'Fast'],
        [1.9, 'Very fast'],
      ].map(([id, label]) => ({ id, label })),
  },
  {
    key: 'adaptive',
    label: 'Keep it smooth',
    items: () => [
      { id: true, label: 'On', sub: 'Lowers resolution when it gets slow' },
      { id: false, label: 'Off', sub: 'Always full resolution' },
    ],
  },
];
const HELP = coarse
  ? [
      ['Left thumb', 'Walk. Push past the ring to run.'],
      ['Right thumb', 'Drag anywhere to look, also while firing.'],
      ['Weapon button', 'Top right: fists, pistol, throw your chai.'],
      ['Big button', 'Punch or fire. Hold to keep firing.'],
    ]
  : [
      ['W A S D', 'Walk · Shift run · Space jump'],
      ['Mouse', 'Look · left click punch / fire · right click slap / aim'],
      ['1  2  wheel', 'Choose a weapon · R reload'],
      ['E', 'Action near you · Q sip · F puff · H / G throw'],
      ['M', 'This menu'],
    ];

let panel = null;
export const settingsOpen = () => !!panel;
export function closeSettings() {
  closeMenu();
  if (panel) panel.remove();
  panel = null;
}
export function toggleSettings() {
  if (panel) return closeSettings();
  if (document.pointerLockElement) document.exitPointerLock();
  panel = document.createElement('div');
  panel.id = 'settings';
  panel.innerHTML = `<div class="sheet" role="dialog" aria-label="Settings">
    <header><b>Settings</b><span id="fps"></span><button type="button" class="x" aria-label="Close settings">${icon('close')}</button></header>
    <div class="cols"><div class="rows"></div><dl></dl></div></div>`;
  const rows = panel.querySelector('.rows');
  for (const r of ROWS) {
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<span>${r.label}</span><button type="button" class="pick" data-key="${r.key}" aria-haspopup="menu" aria-expanded="false" aria-label="${r.label}"><b></b>${icon('more')}</button>`;
    const btn = row.querySelector('button');
    const show = () => {
      btn.querySelector('b').textContent = (
        r.items().find((i) => i.id === settings[r.key]) || r.items()[0]
      ).label;
    };
    show();
    btn.addEventListener('click', () =>
      dropdown(
        btn,
        r.items().map((i) => ({ ...i, sel: i.id === settings[r.key] })),
        (id) => {
          setGfx(r.key, id);
          show();
        },
      ),
    );
    rows.appendChild(row);
  }
  const dl = panel.querySelector('dl');
  for (const [k, v] of HELP) {
    const dt = document.createElement('dt'),
      dd = document.createElement('dd');
    dt.textContent = k;
    dd.textContent = v;
    dl.append(dt, dd);
  }
  panel.querySelector('.x').addEventListener('click', closeSettings);
  panel.addEventListener('pointerdown', (e) => e.target === panel && closeSettings());
  $('app').appendChild(panel);
}
setInterval(() => {
  const el = document.getElementById('fps');
  if (el) el.textContent = `${Math.round(res.fps)} fps · ${Math.round(res.scale * 100)}% resolution`;
}, 500);
onGfx((key) => (key === 'quality' || key === 'adaptive') && resize());
