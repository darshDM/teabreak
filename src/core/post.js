// Final image on "high": the scene goes into a multisampled target, bright parts bloom, then a light
// vignette. On low / medium the scene is drawn straight to the screen (phones).
import * as THREE from 'three';
import { updBatches } from './autobatch.js';
import { cam, renderer, scene } from './engine.js';
import { Q } from './gfx.js';

const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const pass = (fragmentShader, uniforms) => {
  const m = new THREE.Mesh(
    tri,
    new THREE.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec2 v; void main(){ v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: 'varying vec2 v;' + fragmentShader,
    }),
  );
  m.frustumCulled = false;
  const s = new THREE.Scene();
  s.add(m);
  return { s, u: m.material.uniforms };
};
const bright = pass(
  `uniform sampler2D t; void main(){ vec3 c = texture2D(t, v).rgb; float l = max(c.r, max(c.g, c.b));
   gl_FragColor = vec4(c * smoothstep(0.86, 1.0, l), 1.0); }`,
  { t: { value: null } },
);
const blur = pass(
  `uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t, v).rgb * 0.227;
   c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * 0.316;
   c += (texture2D(t, v + d * 3.231).rgb + texture2D(t, v - d * 3.231).rgb) * 0.0703;
   gl_FragColor = vec4(c, 1.0); }`,
  { t: { value: null }, d: { value: new THREE.Vector2() } },
);
const out = pass(
  `uniform sampler2D t, b; void main(){ vec3 c = texture2D(t, v).rgb, g = texture2D(b, v).rgb;
   c = 1.0 - (1.0 - c) * (1.0 - g * 0.42);
   vec2 q = v - 0.5; c *= 1.0 - dot(q, q) * 0.34;
   gl_FragColor = vec4(c, 1.0); }`,
  { t: { value: null }, b: { value: null } },
);
let main = null,
  a = null,
  b = null;
const size = new THREE.Vector2();
function targets() {
  renderer.getDrawingBufferSize(size);
  if (main && main.width === size.x && main.height === size.y) return;
  for (const t of [main, a, b]) if (t) t.dispose();
  main = new THREE.WebGLMultisampleRenderTarget(size.x, size.y, { format: THREE.RGBAFormat });
  main.samples = 4;
  const w = Math.max(8, size.x >> 2),
    h = Math.max(8, size.y >> 2);
  a = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
  b = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false });
}
const draw = (p, target) => {
  renderer.setRenderTarget(target);
  renderer.render(p.s, quadCam);
};
export function renderFrame() {
  updBatches();
  if (!Q.bloom || !renderer.capabilities.isWebGL2) {
    renderer.render(scene, cam);
    return;
  }
  targets();
  renderer.setRenderTarget(main);
  renderer.render(scene, cam);
  bright.u.t.value = main.texture;
  draw(bright, a);
  for (const r of [1, 2.4]) {
    blur.u.t.value = a.texture;
    blur.u.d.value.set(r / a.width, 0);
    draw(blur, b);
    blur.u.t.value = b.texture;
    blur.u.d.value.set(0, r / a.height);
    draw(blur, a);
  }
  out.u.t.value = main.texture;
  out.u.b.value = a.texture;
  draw(out, null);
}
