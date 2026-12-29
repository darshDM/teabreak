// Canvas textures, floor/ceiling slabs, canvas-drawn planes and text signs.
import * as THREE from 'three';
import { scene } from './engine.js';
import { box } from './batch.js';
import { registerSurfaces } from './surface.js';
import { dimAtNight } from './nightsigns.js';

/** Floor slab: a thin floor layer over a ceiling layer (colours pick their textures, see surface.js). */
const carpets = [0xcdc7ba, 0x5b6d8a, 0x4a7568, 0x8a6a58],
  ceil = 0xf1f0ec,
  roofM = 0x9a9890,
  edgeM = 0xcfcac0;
registerSurfaces({ TILE: [carpets[0]], CARPET: carpets.slice(1), CEILING: [ceil], CONCRETE: [roofM, edgeM] });
function slab(x0, x1, z0, z1, y, top, bot, th = 0.25) {
  box(x0, y - th * 0.4, z0, x1, y, z1, top);
  box(x0, y - th, z0, x1, y - th * 0.4, z1, bot || edgeM);
}
/** Every sign and canvas plane, in the order they were made. */
const PLANES = [];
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
  dimAtNight(m.material);
  scene.add(m);
  PLANES.push(m);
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

export { PLANES, canvasPlane, carpets, ceil, edgeM, place, roofM, sign, slab };
