// Canvas textures, floor/ceiling slabs, canvas-drawn planes and text signs.
import * as THREE from 'three';
import { scene } from './engine.js';
import { R, TC } from './math.js';

function tex(base, v, px, extra) {
  const s = 64,
    c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  for (let y = 0; y < s; y += px)
    for (let x = 0; x < s; x += px) {
      TC.set(base);
      TC.offsetHSL(0, 0, (R() - 0.5) * v);
      g.fillStyle = TC.getStyle();
      g.fillRect(x, y, px, px);
    }
  if (extra) extra(g, s);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  return t;
}
const lam = (m) =>
  new THREE.MeshLambertMaterial({
    map: m,
  });
const grid = (g, s) => {
  g.fillStyle = 'rgba(0,0,0,.12)';
  g.fillRect(0, 0, s, 2);
  g.fillRect(0, 0, 2, s);
};
const carpets = [
  lam(tex('#b9b0a0', 0.05, 8, grid)),
  lam(tex('#5b6d8a', 0.09, 4)),
  lam(tex('#4f8577', 0.09, 4)),
  lam(tex('#8a6a58', 0.09, 4)),
];
const ceil = lam(
  tex('#f1f0ec', 0.03, 8, (g, s) => {
    g.fillStyle = 'rgba(0,0,0,.14)';
    g.fillRect(0, 0, s, 1);
    g.fillRect(0, 0, 1, s);
    g.fillRect(0, 31, s, 1);
    g.fillRect(31, 0, 1, s);
  }),
);
const roofM = lam(tex('#9a9890', 0.08, 4));
const edgeM = new THREE.MeshLambertMaterial({
  color: 0xcfcac0,
});
function slab(x0, x1, z0, z1, y, top, bot, th = 0.25) {
  const w = x1 - x0,
    d = z1 - z0,
    g = new THREE.BoxGeometry(w, th, d),
    uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 2, (uv.getY(i) * d) / 2);
  const m = new THREE.Mesh(g, [edgeM, edgeM, top, bot || edgeM, edgeM, edgeM]);
  m.position.set((x0 + x1) / 2, y - th / 2, (z0 + z1) / 2);
  m.receiveShadow = y < 0.2;
  scene.add(m);
}
function canvasPlane(cw, ch, w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const g = c.getContext('2d');
  draw(g, cw, ch);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: t,
      transparent: !!opts.tr,
      side: opts.ds ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: !opts.tr,
    }),
  );
  scene.add(m);
  m.userData = {
    g,
    t,
    c,
    draw,
  };
  return m;
}
function sign(txt, w, h, bg, fg) {
  return canvasPlane(
    512,
    Math.round((512 * h) / w),
    w,
    h,
    (g, W, Hc) => {
      if (bg) {
        g.fillStyle = bg;
        g.fillRect(0, 0, W, Hc);
      }
      g.fillStyle = fg;
      let fs = Math.round(Hc * 0.58);
      g.font = `700 ${fs}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;
      while (g.measureText(txt).width > W * 0.92 && fs > 10) {
        fs -= 2;
        g.font = `700 ${fs}px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif`;
      }
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(txt, W / 2, Hc / 2 + 3);
    },
    {
      tr: !bg,
    },
  );
}
const place = (m, x, y, z, ry = 0) => {
  m.position.set(x, y, z);
  m.rotation.y = ry;
  return m;
};

// ---------- palette ----------

export { canvasPlane, carpets, ceil, edgeM, lam, place, roofM, sign, slab, tex };
