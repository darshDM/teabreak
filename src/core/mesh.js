// Shared unit box geometry + cached materials; gb() adds a box mesh to any parent.
import * as THREE from 'three';

// ---------- the player: first-person hands + body ----------
const UB = new THREE.BoxGeometry(1, 1, 1),
  MC = {};
const matc = (c, b) =>
  MC[c + (b ? 'b' : '')] ||
  (MC[c + (b ? 'b' : '')] = b
    ? new THREE.MeshBasicMaterial({
        color: c,
      })
    : new THREE.MeshLambertMaterial({
        color: c,
      }));
const gb = (par, x, y, z, w, h, d, c, b) => {
  const m = new THREE.Mesh(UB, matc(c, b));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.castShadow = !b;
  par.add(m);
  return m;
};

export { UB, gb, matc };
