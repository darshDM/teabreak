// Renderer, scene, camera, sky light and the sun (its shadow follows the player).
import * as THREE from 'three';
import { $ } from './dom.js';

// ---------- renderer ----------
const coarse0 = () => matchMedia('(pointer:coarse)').matches;
const cv = $('c');
const renderer = new THREE.WebGLRenderer({
  canvas: cv,
  antialias: true,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, coarse0() ? 1.3 : 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = coarse0() ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xa6d6ff);
scene.fog = new THREE.Fog(0xa6d6ff, 45, 120);
const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 300);
cam.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight(0xeef6ff, 0x857a68, 0.85));
const sun = new THREE.DirectionalLight(0xfff1d6, 0.8);
sun.position.set(40, 70, 30);
scene.add(sun);
scene.add(sun.target);
sun.castShadow = true;
{
  const S = coarse0() ? 1024 : 2048;
  sun.shadow.mapSize.set(S, S);
  const sc = sun.shadow.camera;
  sc.left = -18;
  sc.right = 18;
  sc.top = 18;
  sc.bottom = -18;
  sc.near = 1;
  sc.far = 160;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
}

// ---------- builders ----------

export { cam, cv, renderer, scene, sun };
