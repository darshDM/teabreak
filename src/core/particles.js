// One GPU point cloud for smoke, steam, chai drops and sparks.
import * as THREE from 'three';
import { scene } from './engine.js';
import { R } from './math.js';
import { SMOKERS, STEAMS } from './state.js';
import { P } from '../player/player.js';
import { speck } from '../player/throwing.js';

// ---------- particles (smoke + steam) ----------
const PMAX = 900,
  pPos = new Float32Array(PMAX * 3),
  pSize = new Float32Array(PMAX),
  pAlpha = new Float32Array(PMAX),
  pShade = new Float32Array(PMAX),
  pCol = new Float32Array(PMAX * 3).fill(1),
  pD = [];
for (let i = 0; i < PMAX; i++) {
  pD.push({
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    max: 1,
    g: 0,
    a: 0,
    s: 0,
  });
  pPos[i * 3 + 1] = -99;
}
const pgeo = new THREE.BufferGeometry();
pgeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
pgeo.setAttribute('size', new THREE.BufferAttribute(pSize, 1));
pgeo.setAttribute('alpha', new THREE.BufferAttribute(pAlpha, 1));
pgeo.setAttribute('shade', new THREE.BufferAttribute(pShade, 1));
pgeo.setAttribute('tint', new THREE.BufferAttribute(pCol, 3));
const puffC = document.createElement('canvas');
puffC.width = puffC.height = 64;
{
  const g = puffC.getContext('2d'),
    gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.45, 'rgba(255,255,255,.5)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
}
const pMat = new THREE.ShaderMaterial({
  uniforms: {
    map: {
      value: new THREE.CanvasTexture(puffC),
    },
    scale: {
      value: 400,
    },
  },
  transparent: true,
  depthWrite: false,
  vertexShader:
    'attribute float size;attribute float alpha;attribute float shade;attribute vec3 tint;varying float vA;varying vec3 vS;uniform float scale;void main(){vA=alpha;vS=tint*shade;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=size*scale/max(0.05,-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:
    'uniform sampler2D map;varying float vA;varying vec3 vS;void main(){float a=texture2D(map,gl_PointCoord).a*vA;if(a<0.01)discard;gl_FragColor=vec4(vS,a);}',
});
const pts = new THREE.Points(pgeo, pMat);
pts.frustumCulled = false;
pts.renderOrder = 3;
pts.userData.noReflect = true;
scene.add(pts);
let pI = 0;
function emit(x, y, z, vx, vy, vz, s, g, life, a, shade, col, grav, fy) {
  const i = pI;
  pI = (pI + 1) % PMAX;
  pPos[i * 3] = x;
  pPos[i * 3 + 1] = y;
  pPos[i * 3 + 2] = z;
  const d = pD[i];
  d.vx = vx;
  d.vy = vy;
  d.vz = vz;
  d.life = life;
  d.max = life;
  d.g = g;
  d.a = a;
  d.s = s;
  d.grav = grav || 0;
  d.fy = fy ?? -99;
  pSize[i] = s;
  pShade[i] = shade;
  const c = col || [1, 1, 1];
  d.col = !!(col && grav && fy !== undefined && c[0] < 0.6);
  pCol[i * 3] = c[0];
  pCol[i * 3 + 1] = c[1];
  pCol[i * 3 + 2] = c[2];
}
function stepParticles(dt) {
  const kd = Math.pow(0.55, dt);
  for (let i = 0; i < PMAX; i++) {
    const d = pD[i];
    if (d.life <= 0) {
      pAlpha[i] = 0;
      continue;
    }
    d.life -= dt;
    if (d.grav) {
      d.vy -= 9.81 * dt;
      if (pPos[i * 3 + 1] + d.vy * dt < d.fy) {
        d.life = 0;
        pAlpha[i] = 0;
        if (d.col && Math.random() < 0.5) speck(pPos[i * 3], d.fy, pPos[i * 3 + 2]);
        continue;
      }
    } else {
      d.vx = d.vx * kd + 0.04 * dt;
      d.vz *= kd;
      d.vy = d.vy * Math.pow(0.8, dt) + 0.04 * dt;
    }
    pPos[i * 3] += d.vx * dt;
    pPos[i * 3 + 1] += d.vy * dt;
    pPos[i * 3 + 2] += d.vz * dt;
    d.s += d.g * dt;
    pSize[i] = d.s;
    const f = Math.max(0, d.life / d.max);
    pAlpha[i] = d.a * Math.min(1, (1 - f) * 8) * f;
  }
  for (const k of ['position', 'size', 'alpha', 'shade', 'tint']) pgeo.attributes[k].needsUpdate = true;
}
const near2 = (o) => (o.x - P.x) ** 2 + (o.z - P.z) ** 2 < 900 && Math.abs((o.y || 0) - P.y) < 6;
let eT = 0;
function emitters(dt) {
  eT += dt;
  if (eT < 0.07) return;
  eT = 0;
  for (const s2 of SMOKERS)
    if (near2(s2)) {
      emit(
        s2.x,
        s2.y,
        s2.z,
        (R() - 0.5) * 0.03,
        0.1 + R() * 0.05,
        (R() - 0.5) * 0.03,
        0.018,
        0.06,
        2.2,
        0.35,
        0.85,
      );
      s2.t -= 0.07;
      if (s2.t < 0) {
        s2.t = 4 + R() * 4;
        for (let i = 0; i < 14; i++) {
          const sp = 0.3 + R() * 0.4;
          emit(
            s2.hx + s2.fx * 0.1,
            s2.hy,
            s2.hz + s2.fz * 0.1,
            s2.fx * sp + (R() - 0.5) * 0.15,
            0.08 + (R() - 0.5) * 0.1,
            s2.fz * sp + (R() - 0.5) * 0.15,
            0.06,
            0.3,
            2.4,
            0.4,
            0.88,
          );
        }
      }
    }
  for (const s2 of STEAMS)
    if (near2(s2))
      emit(
        s2.x + (R() - 0.5) * 0.02,
        s2.y,
        s2.z + (R() - 0.5) * 0.02,
        (R() - 0.5) * 0.02,
        0.14,
        (R() - 0.5) * 0.02,
        s2.big ? 0.06 : 0.03,
        s2.big ? 0.16 : 0.07,
        s2.big ? 1.6 : 1.1,
        s2.big ? 0.4 : 0.28,
        1,
      );
}

// ---------- held chai / cigarette ----------

export { emit, emitters, pMat, stepParticles };
