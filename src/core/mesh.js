// Shared unit shapes + cached materials; gb() adds a box mesh to any parent.
import * as THREE from 'three';
import { BLOB, CYL, ROUND, SOFT, SurfaceMaterial, surfaceFor } from './surface.js';

const UB = new THREE.BoxGeometry(1, 1, 1),
  MC = {};
/** Cached material for a colour. b = unlit / glowing, kind = a SURF value (default: chosen by colour). */
const matc = (c, b, kind, smooth) => {
  const key = c + (b ? 'b' : '') + (kind !== undefined ? 'k' + kind : '') + (smooth ? 's' : '');
  return (
    MC[key] ||
    (MC[key] = b
      ? new THREE.MeshBasicMaterial({ color: c })
      : new SurfaceMaterial({ color: c, kind: kind ?? surfaceFor(c), box: !smooth }))
  );
};
const gb = (par, x, y, z, w, h, d, c, b, kind) => {
  const m = new THREE.Mesh(UB, matc(c, b, kind));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.castShadow = !b;
  par.add(m);
  return m;
};
/** Rounded limb / head / sack: a soft box. */
const gr = (par, x, y, z, w, h, d, c, kind) => {
  const m = new THREE.Mesh(ROUND, matc(c, false, kind, true));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.castShadow = true;
  par.add(m);
  return m;
};
/** Cylinder along an axis ('x' | 'y' | 'z'): r radius, len length. Wheels, barrels, pipes. */
const gc = (par, x, y, z, r, len, axis, c, kind) => {
  const m = new THREE.Mesh(CYL, matc(c, false, kind, true));
  m.position.set(x, y, z);
  m.scale.set(r * 2, len, r * 2);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  m.castShadow = true;
  par.add(m);
  return m;
};

export { BLOB, CYL, ROUND, SOFT, UB, gb, gc, gr, matc };
