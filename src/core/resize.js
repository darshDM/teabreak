// Resize handling and particle size scale.
import { cam, renderer } from './engine.js';
import { Q, res } from './gfx.js';
import { pMat } from './particles.js';
import { VH, VW, layout } from './view.js';

// ---------- loop ----------
const pScale = () =>
  (pMat.uniforms.scale.value = (VH * renderer.getPixelRatio()) / (2 * Math.tan((cam.fov * Math.PI) / 360)));
function resize() {
  layout();
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.dpr) * res.scale);
  renderer.setSize(VW, VH, false);
  cam.aspect = VW / VH;
  cam.updateProjectionMatrix();
  pScale();
}
addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 200));

export { pScale, resize };
