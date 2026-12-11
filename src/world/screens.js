// Cat memes, cat videos and work apps drawn on every monitor (one shared atlas texture).
import * as THREE from 'three';
import { state } from '../core/state.js';

// ---------- cat art (used by every screen) ----------
const tri = (g, a, b, c, d, e, f) => {
  g.beginPath();
  g.moveTo(a, b);
  g.lineTo(c, d);
  g.lineTo(e, f);
  g.fill();
};
function cat(g, x, y, s, o, t) {
  const c = o.c;
  g.fillStyle = c;
  const pl = o.paws ? Math.max(0, Math.sin(t * 14)) * 1.5 * s : 0,
    pr = o.paws ? Math.max(0, Math.sin(t * 14 + 3)) * 1.5 * s : 0;
  g.save();
  g.translate(x + 5.5 * s, y - 3 * s);
  g.rotate(-1.2 + Math.sin(t * 4) * 0.5);
  g.fillRect(0, -1 * s, 7.5 * s, 2 * s);
  g.restore();
  g.fillStyle = c;
  g.fillRect(x - 6 * s, y - 8.5 * s, 12 * s, 8.5 * s);
  g.fillRect(x - 5.5 * s, y - 16.5 * s, 11 * s, 8.5 * s);
  tri(g, x - 5.5 * s, y - 16.4 * s, x - 1.8 * s, y - 16.4 * s, x - 4.8 * s, y - 20 * s);
  tri(g, x + 5.5 * s, y - 16.4 * s, x + 1.8 * s, y - 16.4 * s, x + 4.8 * s, y - 20 * s);
  g.fillStyle = '#f4a6b8';
  tri(g, x - 4.6 * s, y - 16.6 * s, x - 2.8 * s, y - 16.6 * s, x - 4.3 * s, y - 18.6 * s);
  tri(g, x + 4.6 * s, y - 16.6 * s, x + 2.8 * s, y - 16.6 * s, x + 4.3 * s, y - 18.6 * s);
  if (o.c2) {
    g.fillStyle = o.c2;
    for (let i = 0; i < 3; i++) {
      g.fillRect(x - 2.6 * s + i * 2 * s, y - 16.5 * s, 1 * s, 2.4 * s);
      g.fillRect(x - 5 * s + i * 3.5 * s, y - 7.5 * s, 1.2 * s, 4 * s);
    }
  }
  g.fillStyle = o.belly || '#fff';
  g.fillRect(x - 5 * s, y - 1.6 * s - pl, 3 * s, 1.6 * s);
  g.fillRect(x + 2 * s, y - 1.6 * s - pr, 3 * s, 1.6 * s);
  const ey = y - 13 * s;
  if (o.eye == 'closed') {
    g.fillStyle = '#222';
    g.fillRect(x - 4 * s, ey, 2.6 * s, 0.5 * s);
    g.fillRect(x + 1.4 * s, ey, 2.6 * s, 0.5 * s);
  } else if (o.eye == 'wide') {
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(x - 2.6 * s, ey, 1.9 * s, 0, 7);
    g.arc(x + 2.6 * s, ey, 1.9 * s, 0, 7);
    g.fill();
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(x - 2.6 * s, ey, 1 * s, 0, 7);
    g.arc(x + 2.6 * s, ey, 1 * s, 0, 7);
    g.fill();
  } else {
    g.fillStyle = '#7ed957';
    g.fillRect(x - 3.9 * s, ey - 1.1 * s, 2.4 * s, 2.2 * s);
    g.fillRect(x + 1.5 * s, ey - 1.1 * s, 2.4 * s, 2.2 * s);
    g.fillStyle = '#111';
    const lk = o.look || 0;
    g.fillRect(x - 3 * s + lk * s, ey - 1.1 * s, 0.7 * s, 2.2 * s);
    g.fillRect(x + 2.4 * s + lk * s, ey - 1.1 * s, 0.7 * s, 2.2 * s);
  }
  g.fillStyle = '#f48fb1';
  tri(g, x - 0.8 * s, y - 11 * s, x + 0.8 * s, y - 11 * s, x, y - 10 * s);
  if (o.mouth) {
    g.fillStyle = '#3a0d12';
    g.fillRect(x - 1.4 * s, y - 9.8 * s, 2.8 * s, 1.8 * s);
  }
  g.strokeStyle = 'rgba(255,255,255,.7)';
  g.lineWidth = Math.max(1, s * 0.25);
  g.beginPath();
  for (const sd of [-1, 1])
    for (const dy of [-0.5, 0.6]) {
      g.moveTo(x + sd * 2 * s, y - 10.5 * s);
      g.lineTo(x + sd * 6 * s, y - 10.5 * s + dy * s);
    }
  g.stroke();
  if (o.glasses) {
    g.fillStyle = '#111';
    g.fillRect(x - 5 * s, ey - 1.4 * s, 10 * s, 1 * s);
    g.fillRect(x - 4.6 * s, ey - 1 * s, 3.6 * s, 2.4 * s);
    g.fillRect(x + 1 * s, ey - 1 * s, 3.6 * s, 2.4 * s);
  }
  if (o.chai) {
    g.fillStyle = 'rgba(230,240,245,.8)';
    g.fillRect(x + 7 * s, y - 5 * s, 3 * s, 5 * s);
    g.fillStyle = '#b07a3c';
    g.fillRect(x + 7.3 * s, y - 3.6 * s, 2.4 * s, 3.4 * s);
    g.strokeStyle = 'rgba(255,255,255,.6)';
    g.beginPath();
    g.moveTo(x + 8 * s, y - 6 * s);
    g.quadraticCurveTo(x + 7 * s, y - 8 * s, x + 8.5 * s, y - 10 * s + Math.sin(t * 3) * s);
    g.stroke();
  }
  if (o.zz) {
    g.fillStyle = '#fff';
    g.font = `700 ${4 * s}px sans-serif`;
    g.fillText('z', x + 6 * s, y - 17 * s - ((t * 4) % 4) * s);
    g.font = `700 ${3 * s}px sans-serif`;
    g.fillText('z', x + 8.5 * s, y - 20 * s);
  }
}
const CATS = [
  {
    c: '#f0a04b',
    c2: '#c96f1f',
  },
  {
    c: '#2b2b2b',
    belly: '#2b2b2b',
  },
  {
    c: '#e8e8e8',
  },
  {
    c: '#8d939b',
    c2: '#6b7078',
  },
  {
    c: '#d9b38c',
    c2: '#a07850',
  },
];
const MEMES = [
  [
    'BUILD PASSED',
    'ON FIRST TRY',
    {
      ...CATS[0],
      glasses: 1,
    },
    '#4a90d9',
  ],
  [
    'ME AFTER A',
    '"SMALL FIX" IN PROD',
    {
      ...CATS[2],
      eye: 'wide',
      mouth: 1,
    },
    '#c0392b',
  ],
  [
    'MONDAY STANDUP',
    'CAMERA OFF, OBVIOUSLY',
    {
      ...CATS[3],
      eye: 'closed',
      zz: 1,
    },
    '#6c5ce7',
  ],
  [
    'CHAI BREAK?',
    'ALWAYS.',
    {
      ...CATS[4],
      chai: 1,
    },
    '#e67e22',
  ],
  [
    'IT WORKS ON',
    'MY MACHINE',
    {
      ...CATS[1],
    },
    '#16a085',
  ],
  [
    'CLIENT: ONE LAST',
    'CHANGE PLEASE',
    {
      ...CATS[0],
      eye: 'wide',
      mouth: 1,
    },
    '#8e44ad',
  ],
  [
    'WAITING FOR',
    'APPRAISAL LETTER',
    {
      ...CATS[3],
      look: 1,
    },
    '#2c3e50',
  ],
  [
    'FRIDAY 6 PM',
    'DEPLOY? NO.',
    {
      ...CATS[2],
      glasses: 1,
    },
    '#d35400',
  ],
];
function caption(g, txt, x, y, w, fs) {
  g.font = `900 ${fs}px Impact,"Arial Black",sans-serif`;
  let f = fs;
  while (g.measureText(txt).width > w * 0.94 && f > 8) {
    f--;
    g.font = `900 ${f}px Impact,"Arial Black",sans-serif`;
  }
  g.textAlign = 'center';
  g.lineWidth = Math.max(2, f / 6);
  g.strokeStyle = '#000';
  g.strokeText(txt, x, y);
  g.fillStyle = '#fff';
  g.fillText(txt, x, y);
  g.textAlign = 'left';
}
function drawMeme(g, x, y, w, h, m, t) {
  g.fillStyle = m[3];
  g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.08)';
  for (let i = 0; i < 6; i++) g.fillRect(x + (i * w) / 6, y, w / 12, h);
  cat(g, x + w / 2, y + h * 0.9, h / 30, m[2], t);
  caption(g, m[0], x + w / 2, y + h * 0.17, w, h * 0.14);
  caption(g, m[1], x + w / 2, y + h * 0.97, w, h * 0.14);
}
const VIDS = [
  ['cat_vs_laser.mp4', 'laser'],
  ['keyboard_cat_live.mp4', 'keys'],
  ['box_cat_jump.mp4', 'box'],
  ['yarn_chaos.mp4', 'yarn'],
  ['cat_reads_build_logs.mp4', 'logs'],
];
function drawVid(g, x, y, w, h, v, t) {
  const k = VIDS[v][1],
    s = h / 34;
  g.fillStyle = '#d8c3a5';
  g.fillRect(x, y, w, h * 0.62);
  g.fillStyle = '#8b6b4a';
  g.fillRect(x, y + h * 0.62, w, h * 0.38);
  g.fillStyle = 'rgba(0,0,0,.08)';
  for (let i = 0; i < w; i += w / 8) g.fillRect(x + i, y + h * 0.62, 2, h * 0.38);
  const fy = y + h * 0.84;
  if (k == 'laser') {
    const dx = x + w * (0.5 + 0.38 * Math.sin(t * 1.6));
    g.fillStyle = '#ff1f1f';
    g.beginPath();
    g.arc(dx, fy - 2, s * 1.1, 0, 7);
    g.fill();
    cat(
      g,
      x + w * (0.5 + 0.34 * Math.sin(t * 1.6 - 0.6)),
      fy,
      s,
      {
        ...CATS[0],
        eye: 'wide',
        look: Math.sign(Math.cos(t * 1.6)),
      },
      t,
    );
  } else if (k == 'keys') {
    cat(
      g,
      x + w / 2,
      fy - s * 2,
      s,
      {
        ...CATS[1],
        paws: 1,
      },
      t,
    );
    g.fillStyle = '#222';
    g.fillRect(x + w * 0.2, fy - s * 1.5, w * 0.6, s * 3);
    g.fillStyle = '#555';
    for (let i = 0; i < 12; i++) g.fillRect(x + w * 0.22 + i * w * 0.048, fy - s * 1.1, w * 0.04, s * 1);
  } else if (k == 'box') {
    g.fillStyle = '#c49a6c';
    g.fillRect(x + w * 0.38, fy - s * 8, w * 0.24, s * 8);
    g.fillStyle = '#a87d50';
    g.fillRect(x + w * 0.38, fy - s * 8, w * 0.24, s * 1.2);
    const j = Math.abs(Math.sin(t * 2.2));
    cat(
      g,
      x + w / 2,
      fy - s * 6 - j * h * 0.25,
      s,
      {
        ...CATS[2],
        eye: j > 0.5 ? 'wide' : 'open',
      },
      t,
    );
  } else if (k == 'yarn') {
    const yx = x + w * (0.5 + 0.4 * Math.sin(t * 0.9 + 1));
    g.fillStyle = '#e84393';
    g.beginPath();
    g.arc(yx, fy - s * 2, s * 2.2, 0, 7);
    g.fill();
    g.strokeStyle = '#fff';
    g.beginPath();
    g.arc(yx, fy - s * 2, s * 1.3, t * 3, t * 3 + 3);
    g.stroke();
    cat(
      g,
      x + w * (0.5 + 0.36 * Math.sin(t * 0.9 + 0.6)),
      fy,
      s,
      {
        ...CATS[4],
      },
      t,
    );
  } else {
    g.fillStyle = '#0b0f14';
    g.fillRect(x + w * 0.06, y + h * 0.1, w * 0.5, h * 0.6);
    g.fillStyle = '#39d353';
    g.font = `${Math.max(8, h * 0.06)}px monospace`;
    for (let i = 0; i < 7; i++) {
      const n = (i + Math.floor(t * 3)) % 9;
      g.fillText(
        [
          'BUILD #' + (420 + n),
          'npm WARN deprecated',
          '✔ tests 128 passed',
          'ERROR: timeout',
          'retrying...',
          '✔ deployed to qa',
          'linting...',
          'PASS api.spec',
          'FAIL ui.spec',
        ][n],
        x + w * 0.08,
        y + h * 0.17 + i * h * 0.08,
      );
    }
    cat(
      g,
      x + w * 0.77,
      fy,
      s,
      {
        ...CATS[3],
        eye: 'wide',
        look: -1,
      },
      t,
    );
  }
  g.fillStyle = 'rgba(0,0,0,.55)';
  g.fillRect(x, y + h * 0.88, w, h * 0.12);
  g.fillStyle = '#555';
  g.fillRect(x + h * 0.12, y + h * 0.935, w - h * 0.6, Math.max(2, h * 0.02));
  const p = (t * 0.02) % 1;
  g.fillStyle = '#ff3b30';
  g.fillRect(x + h * 0.12, y + h * 0.935, (w - h * 0.6) * p, Math.max(2, h * 0.02));
  g.fillStyle = '#fff';
  tri(g, x + h * 0.03, y + h * 0.905, x + h * 0.03, y + h * 0.98, x + h * 0.09, y + h * 0.94);
  g.font = `${Math.max(8, h * 0.055)}px sans-serif`;
  g.fillText(VIDS[v][0], x + h * 0.04, y + h * 0.08);
  g.textAlign = 'right';
  g.fillText(
    Math.floor((p * 190) / 60) + ':' + String(Math.floor((p * 190) % 60)).padStart(2, '0') + ' / 3:10',
    x + w - h * 0.04,
    y + h * 0.97,
  );
  g.textAlign = 'left';
}
function lrng(n) {
  let s = n * 9301 + 49297;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}
function drawWork(g, x, y, w, h, kind, t) {
  const r = lrng(kind + 3);
  if (kind == 0) {
    g.fillStyle = '#1e1f29';
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 11; i++) {
      let cx = x + w * 0.08 + r() * w * 0.08;
      for (let j = 0; j < 3; j++) {
        const lw = r() * w * 0.22 + w * 0.04;
        g.fillStyle = pick2(r, ['#c792ea', '#82aaff', '#c3e88d', '#e4e6f0', '#f78c6c']);
        g.fillRect(cx, y + h * 0.08 + i * h * 0.08, lw, h * 0.035);
        cx += lw + w * 0.02;
      }
    }
  } else if (kind == 1) {
    g.fillStyle = '#fff';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#1d6f42';
    g.fillRect(x, y, w, h * 0.12);
    g.fillStyle = '#e8f0ea';
    g.fillRect(x, y + h * 0.12, w, h * 0.08);
    g.strokeStyle = '#d0d7d2';
    g.lineWidth = 1;
    for (let i = 0; i < 10; i++) {
      g.beginPath();
      g.moveTo(x, y + h * 0.2 + i * h * 0.08);
      g.lineTo(x + w, y + h * 0.2 + i * h * 0.08);
      g.stroke();
    }
    for (let j = 0; j < 6; j++) {
      g.beginPath();
      g.moveTo(x + (j * w) / 6, y + h * 0.12);
      g.lineTo(x + (j * w) / 6, y + h);
      g.stroke();
    }
    g.fillStyle = '#333';
    g.font = `${h * 0.055}px sans-serif`;
    for (let i = 0; i < 9; i++)
      for (let j = 1; j < 6; j++)
        g.fillText(((r() * 9000 + 100) | 0) + '', x + (j * w) / 6 + 3, y + h * 0.26 + i * h * 0.08);
    g.fillStyle = '#fff';
    g.font = `bold ${h * 0.07}px sans-serif`;
    g.fillText('Q3_billing_FINAL_v7.xlsx', x + 6, y + h * 0.09);
  } else if (kind == 2) {
    g.fillStyle = '#1f1f2b';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#fff';
    g.font = `bold ${h * 0.07}px sans-serif`;
    g.fillText('Daily Standup · 10:30 AM IST', x + 6, y + h * 0.09);
    const nm = ['Rahul K', 'Ananya S', 'Priya M', "Kiran's cat"];
    for (let i = 0; i < 4; i++) {
      const tx = x + ((i % 2) * w) / 2 + 4,
        ty = y + h * 0.13 + (i >> 1) * h * 0.43,
        tw = w / 2 - 8,
        th = h * 0.4;
      g.fillStyle = ['#3a3f5c', '#2f4f4f', '#4b3a5c', '#3c4a3a'][i];
      g.fillRect(tx, ty, tw, th);
      if (i == 3)
        cat(
          g,
          tx + tw / 2,
          ty + th * 0.98,
          th / 24,
          {
            ...CATS[0],
            look: Math.sin(t) > 0 ? 1 : -1,
          },
          t,
        );
      else {
        g.fillStyle = ['#e17055', '#00b894', '#fdcb6e'][i];
        g.beginPath();
        g.arc(tx + tw / 2, ty + th * 0.45, th * 0.22, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.font = `bold ${th * 0.18}px sans-serif`;
        g.fillText(
          nm[i]
            .split(' ')
            .map((s) => s[0])
            .join(''),
          tx + tw / 2,
          ty + th * 0.52,
        );
        g.textAlign = 'left';
      }
      g.fillStyle = '#fff';
      g.font = `${h * 0.05}px sans-serif`;
      g.fillText(nm[i], tx + 4, ty + th - 4);
    }
  } else {
    g.fillStyle = '#f4f5f7';
    g.fillRect(x, y, w, h);
    ['TO DO', 'IN PROGRESS', 'DONE'].forEach((c, i) => {
      const cx = x + (i * w) / 3 + 4;
      g.fillStyle = '#e3e6eb';
      g.fillRect(cx, y + h * 0.06, w / 3 - 8, h * 0.9);
      g.fillStyle = '#555';
      g.font = `bold ${h * 0.055}px sans-serif`;
      g.fillText(c, cx + 4, y + h * 0.14);
      for (let j = 0; j < 3 + (i % 2); j++) {
        g.fillStyle = '#fff';
        g.fillRect(cx + 4, y + h * 0.19 + j * h * 0.19, w / 3 - 16, h * 0.15);
        g.fillStyle = ['#0052cc', '#36b37e', '#ff5630', '#ffab00'][(i + j) % 4];
        g.fillRect(cx + 4, y + h * 0.19 + j * h * 0.19, 4, h * 0.15);
        g.fillStyle = '#999';
        g.fillRect(cx + 12, y + h * 0.23 + j * h * 0.19, (w / 3 - 30) * (0.5 + r() * 0.5), h * 0.03);
      }
    });
  }
}
const pick2 = (r, a) => a[Math.floor(r() * a.length)];

// atlas: 16 cells of 256x160 for all other monitors
const AC = document.createElement('canvas');
AC.width = 1024;
AC.height = 640;
const AG = AC.getContext('2d');
const atlasTex = new THREE.CanvasTexture(AC);
atlasTex.minFilter = THREE.LinearFilter;
atlasTex.generateMipmaps = false;
// cell kinds: 0-7 memes, 8-12 videos, 13-15 work (code, sheet, standup) + kanban shares 12? keep: 13 code,14 sheet,15 standup
const CELL = (i) => (i < 8 ? ['m', i] : i < 13 ? ['v', i - 8] : ['w', [0, 1, 2][i - 13]]);
function drawCell(i, t) {
  const x = (i % 4) * 256,
    y = (i >> 2) * 160,
    [k, n] = CELL(i);
  AG.save();
  AG.beginPath();
  AG.rect(x, y, 256, 160);
  AG.clip();
  if (k == 'm') drawMeme(AG, x, y, 256, 160, MEMES[n], t + i);
  else if (k == 'v') drawVid(AG, x, y, 256, 160, n, t + i * 1.7);
  else drawWork(AG, x, y, 256, 160, n, t);
  AG.restore();
}
function drawAtlas(t, animOnly) {
  for (let i = 0; i < 16; i++) {
    const k = CELL(i)[0];
    if (!animOnly || k == 'v' || i == 15) drawCell(i, t);
  }
  atlasTex.needsUpdate = true;
}

export { MEMES, VIDS, atlasTex, drawAtlas, drawMeme, drawVid, lrng };
