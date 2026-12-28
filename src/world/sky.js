// Sky, clouds, time of day, the shadow light, street lamps and live reflections.
// updSky(dt) runs every frame before the render and fills the shared uniforms in core/env.js.
import * as THREE from 'three';
import { ENV, ENV_GLSL, LAMPS } from '../core/env.js';
import { cam, renderer, scene, sun } from '../core/engine.js';
import { LAMP_POSTS as posts } from '../core/batch.js';
import { Q, TIMES, onGfx, settings } from '../core/gfx.js';
import { setSignLight } from '../core/nightsigns.js';
import { P } from '../player/player.js';

const DAY = 720; // seconds for a full day when time is on "auto"
export const clock = { hour: 16.2 }; // you clock in on a golden Friday afternoon

// hour: sun elevation comes from the clock; colours are keyed by it (linear, before the tone curve)
const KEYS = [
  // elev, sun colour, zenith, horizon, ground, fog
  [-0.35, [0.1, 0.15, 0.3], [0.006, 0.011, 0.032], [0.022, 0.032, 0.066], [0.018, 0.02, 0.028], 0.0062],
  [-0.08, [0.25, 0.16, 0.2], [0.03, 0.05, 0.14], [0.34, 0.17, 0.14], [0.06, 0.05, 0.05], 0.0075],
  [0.08, [2.3, 1.0, 0.4], [0.08, 0.17, 0.42], [0.86, 0.47, 0.25], [0.17, 0.12, 0.09], 0.0085],
  [0.35, [3.1, 2.25, 1.35], [0.1, 0.25, 0.62], [0.66, 0.64, 0.58], [0.26, 0.21, 0.16], 0.0062],
  [0.9, [3.1, 2.85, 2.45], [0.085, 0.25, 0.7], [0.5, 0.66, 0.84], [0.3, 0.27, 0.22], 0.0045],
];
const A = new THREE.Color(),
  V = new THREE.Vector3();
function keyed(e) {
  let i = 0;
  while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
  const a = KEYS[i],
    b = KEYS[i + 1],
    t = Math.max(0, Math.min(1, (e - a[0]) / (b[0] - a[0])));
  const mix = (u, k) => u.value.setRGB(...a[k]).lerp(A.setRGB(...b[k]), t);
  mix(ENV.uSunCol, 1);
  mix(ENV.uZenith, 2);
  mix(ENV.uHorizon, 3);
  mix(ENV.uGround, 4);
  ENV.uFog.value = a[5] + (b[5] - a[5]) * t;
}

const screen = (v) => {
  v *= 0.82;
  return Math.pow(
    Math.min(1, Math.max(0, (v * (2.51 * v + 0.03)) / (v * (2.43 * v + 0.59) + 0.14))),
    1 / 2.2,
  );
};
const rain = { v: 0 };
function daylight(dt) {
  const want = TIMES[settings.time];
  if (want === null || want === undefined) clock.hour = (clock.hour + (dt * 24) / DAY) % 24;
  else {
    let d = want - clock.hour;
    if (d > 12) d -= 24;
    if (d < -12) d += 24;
    clock.hour = (clock.hour + d * Math.min(1, dt * 1.6) + 24) % 24; // glide to the chosen hour
  }
  rain.v += ((settings.weather === 'rain' ? 1 : 0) - rain.v) * Math.min(1, dt * 0.8);
  // sun path: up in the east (+x), down in the west, leaning to the south (+z)
  const a = ((clock.hour - 6) / 12) * Math.PI,
    e = Math.sin(a) * 0.92;
  keyed(e);
  const night = Math.max(0, Math.min(1, (0.1 - e) / 0.22));
  ENV.uNight.value = night;
  const S = ENV.uSunDir.value;
  if (e > -0.06) S.set(Math.cos(a) * 0.85, Math.max(0.07, e), 0.42).normalize();
  else S.set(-0.35, 0.72, 0.5).normalize(); // the moon
  ENV.uCover.value = 0.42 + rain.v * 0.45;
  ENV.uWet.value = 0.22 + rain.v * 0.78;
  if (rain.v > 0.01) {
    // overcast: softer sun, greyer sky, more haze
    ENV.uSunCol.value.multiplyScalar(1 - rain.v * 0.72);
    const g = (ENV.uHorizon.value.r + ENV.uHorizon.value.g + ENV.uHorizon.value.b) / 3;
    ENV.uHorizon.value.lerp(A.setRGB(g * 0.72, g * 0.76, g * 0.8), rain.v * 0.8);
    ENV.uZenith.value.lerp(A.setRGB(g * 0.4, g * 0.44, g * 0.5), rain.v * 0.8);
    ENV.uFog.value *= 1 + rain.v * 1.6;
  }
  const h = ENV.uHorizon.value;
  scene.fog.color.setRGB(screen(h.r), screen(h.g), screen(h.b));
  scene.fog.density = P.inside ? 0.0001 : ENV.uFog.value;
  setSignLight(1 - 0.4 * night);
}

// ---------- sky dome ----------
const dome = new THREE.Mesh(
  new THREE.SphereGeometry(1, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: ENV,
    vertexShader: `varying vec3 vD; void main(){ vD = position;
      vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `${ENV_GLSL}
varying vec3 vD;
float cloud(vec2 p){ // two drifting layers of the noise texture
  vec2 w = vec2(uTime * 0.0045, uTime * 0.002);
  float a = texture2D(uNoise, p * 0.05 + w * 0.6).r, b = texture2D(uNoise, p * 0.13 + w).g, c = texture2D(uNoise, p * 0.37 - w).g;
  return a * 0.62 + b * 0.26 + c * 0.12;
}
void main(){
  vec3 d = normalize(vD);
  float y = max(d.y, 0.0), s = max(dot(d, uSunDir), 0.0);
  vec3 col = mix(uHorizon, uZenith, 1.0 - pow(1.0 - y, 3.2));
  col += uSunCol * (pow(s, 7.0) * 0.07 + pow(s, 90.0) * 0.22) * (1.0 - uNight * 0.6);
  float disc = smoothstep(0.99962, 0.99985, s);
  float stars = 0.0;
  if (uNight > 0.3) {
    vec3 g = floor(d * 190.0);
    stars = step(0.9982, fract(sin(dot(g, vec3(12.9, 78.2, 37.7))) * 43758.5)) * uNight * smoothstep(0.05, 0.3, d.y);
  }
  // cumulus on a plane 1 unit up: lit from the sun side, darker underneath, silver at the rim
  float k = 0.0;
  if (d.y > 0.015) {
    vec2 p = d.xz / (d.y + 0.09) * 2.6;
    float n = cloud(p), lo = 0.67 - uCover * 0.42;
    k = smoothstep(lo, lo + 0.17, n) * smoothstep(0.015, 0.16, d.y);
    float toSun = cloud(p + uSunDir.xz / (uSunDir.y + 0.35) * 0.3);
    float light = clamp(0.62 + (n - toSun) * 2.6, 0.0, 1.0), thick = smoothstep(lo, lo + 0.5, n);
    vec3 cc = mix(uHorizon * 0.62 + uZenith * 0.3, uHorizon * 0.55 + uSunCol * 0.27, light * (1.0 - thick * 0.45));
    cc += uSunCol * pow(s, 12.0) * (1.0 - thick) * 0.25;
    col = mix(col, cc, k * 0.94);
  }
  col += (vec3(0.8, 0.85, 1.0) * stars + uSunCol * disc * mix(9.0, 5.0, uNight)) * (1.0 - k);
  col = mix(fogTint(d), col, smoothstep(-0.02, 0.11, d.y));
  gl_FragColor = vec4(toScreen(col), 1.0);
}`,
  }),
);
dome.frustumCulled = false;
dome.renderOrder = 1; // after the opaque city: most of the sky is hidden, don't shade it
scene.add(dome);

// ---------- street lamps ----------
const flash = { t: 0, x: 0, y: 0, z: 0 };
/** Muzzle flash light at a point. */
export function flashAt(x, y, z) {
  Object.assign(flash, { t: 1, x, y, z });
}
let lampT = 0;
const nearest = [];
function lamps(dt) {
  flash.t = Math.max(0, flash.t - dt * 14);
  const pos = ENV.uLampPos.value,
    col = ENV.uLampCol.value;
  pos[0].set(flash.x, flash.y, flash.z, 9);
  col[0].set(9, 6, 2.6).multiplyScalar(flash.t);
  const n = ENV.uNight.value;
  lampT -= dt;
  if (lampT < 0) {
    lampT = 0.4;
    nearest.length = 0;
    if (n > 0.05)
      nearest.push(
        ...posts
          .map((p) => [(p.x - P.x) ** 2 + (p.z - P.z) ** 2, p])
          .sort((a, b) => a[0] - b[0])
          .slice(0, LAMPS - 1)
          .map((e) => e[1]),
      );
  }
  for (let i = 1; i < LAMPS; i++) {
    const p = nearest[i - 1];
    if (p) {
      pos[i].set(p.x, p.y - 0.15, p.z, 15);
      col[i].set(7.5, 4.9, 2.3).multiplyScalar(n);
    } else col[i].set(0, 0, 0);
  }
}

// ---------- the shadow light ----------
let shadowT = 0,
  wasIn = null;
const right = new THREE.Vector3(),
  up = new THREE.Vector3(),
  look = new THREE.Vector3();
function shadows() {
  const inside = Math.abs(P.x) < 15 && Math.abs(P.z) < 10 && P.y < 15.5;
  P.inside = inside;
  ENV.uIndoor.value = inside ? 1 : 0;
  const c = sun.shadow.camera;
  if (inside) {
    // ceiling light of this floor: straight down from just under the ceiling
    const f = Math.floor((P.y + 0.6) / 4) * 4;
    ENV.uFloorY.value = f;
    look.set(0, 1, 0.03).normalize();
    sun.position.set(Math.max(-4, Math.min(4, P.x)), f + 3.62, 0);
    if (c.right !== 13) setCam(c, 13, 0.02, 3.9);
  } else {
    look.copy(ENV.uSunDir.value);
    // centre a little ahead of the camera and snap to shadow texels so edges don't crawl
    const r = Q.reach,
      px = (2 * r) / Q.shadow;
    V.set(P.x - Math.sin(P.yaw) * r * 0.45, P.y, P.z - Math.cos(P.yaw) * r * 0.45);
    right.set(0, 1, 0).cross(look).normalize();
    up.crossVectors(look, right);
    const a = Math.round(V.dot(right) / px) * px - V.dot(right),
      b = Math.round(V.dot(up) / px) * px - V.dot(up);
    V.addScaledVector(right, a).addScaledVector(up, b);
    sun.position.copy(V).addScaledVector(look, 70);
    if (c.right !== r) setCam(c, r, 5, 150);
  }
  sun.target.position.copy(sun.position).sub(look);
  sun.updateMatrixWorld();
  sun.target.updateMatrixWorld();
  sun.shadow.bias = inside ? -0.002 : -0.0006;
  sun.shadow.normalBias = inside ? 0.015 : 0.04;
  // every frame on fast machines, every other frame on phones
  if (wasIn !== inside || --shadowT <= 0) {
    shadowT = Q.soft === 2 ? 1 : 2;
    renderer.shadowMap.needsUpdate = true;
    wasIn = inside;
  }
}
function setCam(c, r, near, far) {
  c.left = c.bottom = -r;
  c.right = c.top = r;
  c.near = near;
  c.far = far;
  c.updateProjectionMatrix();
}

// ---------- reflections: a small cube map of the surroundings, refreshed one face at a time ----------
let cubes = [],
  face = 0,
  back = 0,
  cubeT = 0;
const cubeAt = new THREE.Vector3(0, -999, 0),
  eye = new THREE.PerspectiveCamera(90, 1, 0.1, 220);
const DIRS = [
  [1, 0, 0, 0, -1, 0],
  [-1, 0, 0, 0, -1, 0],
  [0, 1, 0, 0, 0, 1],
  [0, -1, 0, 0, 0, -1],
  [0, 0, 1, 0, -1, 0],
  [0, 0, -1, 0, -1, 0],
];
function makeCubes() {
  for (const c of cubes) c.dispose();
  cubes = [0, 1].map(() => {
    const t = new THREE.WebGLCubeRenderTarget(Q.cube, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    return t;
  });
  ENV.uCubeMip.value = Math.log2(Q.cube) - 1;
  face = 0;
  cubeAt.y = -999;
}
// Your own hands and body, particles and rain stay out of reflections: userData.noReflect.
cam.userData.noReflect = true;
function renderFace(target, i, pos) {
  const d = DIRS[i];
  eye.position.copy(pos);
  eye.up.set(d[3], d[4], d[5]);
  eye.lookAt(V.set(pos.x + d[0], pos.y + d[1], pos.z + d[2]));
  eye.updateMatrixWorld();
  const hidden = scene.children.filter((o) => o.visible && o.userData.noReflect);
  for (const o of hidden) o.visible = false;
  const need = renderer.shadowMap.needsUpdate;
  if (reflections.done) renderer.shadowMap.needsUpdate = false; // the first capture needs one
  target.texture.generateMipmaps = i === 5;
  renderer.setRenderTarget(target, i);
  renderer.clear();
  renderer.render(scene, eye);
  renderer.setRenderTarget(null);
  renderer.shadowMap.needsUpdate = need;
  for (const o of hidden) o.visible = true;
}
function reflections(dt) {
  if (!cubes.length) {
    makeCubes();
    ENV.uCube.value = cubes[1].texture;
  }
  cubeT += dt;
  const inside = ENV.uIndoor.value > 0.5,
    y = inside ? ENV.uFloorY.value + 1.7 : P.y + 1.8;
  if (face === 0) {
    const moved = Math.hypot(cubeAt.x - P.x, cubeAt.z - P.z) + Math.abs(cubeAt.y - y) * 3;
    if (moved < (Q.live ? 2.5 : 14) && cubeT < (Q.live ? 5 : 20)) return;
    cubeT = 0;
    cubeAt.set(P.x, y, P.z);
  }
  const first = !reflections.done;
  do renderFace(cubes[back], face, cubeAt);
  while (++face < 6 && first);
  if (face >= 6) {
    face = 0;
    reflections.done = true;
    ENV.uCube.value = cubes[back].texture;
    ENV.uCubePos.value.copy(cubeAt);
    back = 1 - back;
  }
}
onGfx((key) => {
  if (key === 'quality') {
    makeCubes();
    back = 0;
    reflections.done = false;
    ENV.uCube.value = cubes[1].texture;
  }
  if (key === 'time' || key === 'weather') cubeT = 99;
});

// ---------- rain ----------
const DROPS = 700;
const drops = (() => {
  const p = new Float32Array(DROPS * 6);
  for (let i = 0; i < DROPS; i++) {
    const x = Math.random(),
      y = Math.random(),
      z = Math.random();
    p.set([x, y, z, x, y, z], i * 6);
  }
  const g = new THREE.BufferGeometry(),
    end = new Float32Array(DROPS * 2);
  for (let i = 0; i < DROPS; i++) end[i * 2 + 1] = 1;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const m = new THREE.LineSegments(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...ENV, uEye: { value: new THREE.Vector3() }, uAmt: { value: 0 } },
      vertexShader: `attribute float end; uniform float uTime; uniform vec3 uEye; varying float vA;
        void main(){ vec3 b = vec3(18.0, 12.0, 18.0), p = position * b; p.y -= uTime * (13.0 + position.x * 4.0); p.x += uTime * 0.6;
          p = mod(p - uEye, b) - b * 0.5 + uEye; p.y += end * 0.38; vA = 1.0 - end;
          bool in1 = abs(p.x) < 15.3 && abs(p.z) < 10.3 && p.y < 16.5;
          if (in1) p.y = -99.0; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform float uAmt; uniform vec3 uHorizon; varying float vA;
        void main(){ gl_FragColor = vec4(pow(uHorizon, vec3(0.45)) * 1.1, (0.12 + 0.3 * vA) * uAmt); }`,
    }),
  );
  m.frustumCulled = false;
  m.renderOrder = 4;
  m.visible = false;
  scene.add(m);
  m.userData.noReflect = true;
  return m;
})();

export function updSky(dt) {
  ENV.uTime.value += dt;
  ENV.uPanic.value = Math.max(0, ENV.uPanic.value - dt / 5);
  dome.position.copy(cam.position);
  daylight(dt);
  lamps(dt);
  shadows();
  drops.visible = rain.v > 0.05;
  if (drops.visible) {
    drops.material.uniforms.uEye.value.copy(cam.position);
    drops.material.uniforms.uAmt.value = rain.v;
  }
  reflections(dt);
}
