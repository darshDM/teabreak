// The static batches: boxes pushed here while the world is built become instanced meshes
// (world/build.js). Kept free of imports so any builder can use it.
// B always holds the batch being built; the streamed city swaps in a fresh one per block (world/stream.js).
export const B = { l: [], b: [], g: [] }; // lit, unlit / glowing, glass
/** Every batch that is in the world right now (bullets test their boxes). */
export const BATCHES = [{ ...B }];
/** Lamp heads {x, y, z}; the nearest ones light the street after dark (world/sky.js). */
export const LAMP_POSTS = [];
/**
 * Axis-aligned box between two corners. Returns the entry [cx, cy, cz, w, h, d, colour]; style it:
 * Once drawn, e.im / e.ij say which instanced mesh holds it.
 *   e.shape = 'round' | 'soft' | 'blob' | 'cyl'   e.rot = [rx, ry, rz]   e.kind = SURF.x
 */
export const box = (x0, y0, z0, x1, y1, z1, c, k = 'l') => {
  const e = [
    (x0 + x1) / 2,
    (y0 + y1) / 2,
    (z0 + z1) / 2,
    Math.abs(x1 - x0),
    Math.abs(y1 - y0),
    Math.abs(z1 - z0),
    c,
  ];
  B[k].push(e);
  return e;
};
/** Box by centre and size. */
export const bc = (x, y, z, w, h, d, c, k) =>
  box(x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, c, k);
/** Same, with a shape (and rotation / surface kind). */
export const shaped = (shape, x, y, z, w, h, d, c, o) => Object.assign(bc(x, y, z, w, h, d, c), { shape }, o);
/** A model's part list ([shape, x, y, z, w, h, d, colour, kind, rot], see world/vehicles.js) at x, z. turn = quarter turns. */
export function model(parts, x, y, z, turn = 0) {
  for (const [shape, px, py, pz, w, h, d, c, kind, rot] of parts) {
    let qx = px,
      qz = pz,
      r = rot || [0, 0, 0];
    for (let i = 0; i < turn; i++) [qx, qz] = [qz, -qx];
    r = [r[0], r[1] + (turn * Math.PI) / 2, r[2]];
    const e = bc(x + qx, y + py, z + qz, w, h, d, c);
    e.shape = shape;
    if (kind !== undefined) e.kind = kind;
    if (r[0] || r[1] || r[2]) e.rot = r;
  }
}
/** Wheel / drum: axis 'x' | 'y' | 'z', r radius, len length. */
export const drum = (x, y, z, r, len, axis, c, o) =>
  shaped('cyl', x, y, z, r * 2, len, r * 2, c, {
    rot: axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : undefined,
    ...o,
  });
