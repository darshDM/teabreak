// Renderer, scene, camera and the one shadow-casting light. The light is the sun outdoors and the
// ceiling lights of the current floor indoors: world/sky.js moves it and sets its colour.
import * as THREE from 'three';
import { $ } from './dom.js';
import { Q, onGfx } from './gfx.js';
import { initSurfaces } from './surface.js';

// Fog for unlit materials (signs, screens, sprites). Lit surfaces do their own (core/surface.js).
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, 1.0 - exp( - fogDensity * max( fogDepth - 6.0, 0.0 ) ) );
#endif`;

const cv = $('c');
const renderer = new THREE.WebGLRenderer({
  canvas: cv,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false; // sky.js asks for updates
initSurfaces(renderer);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xbfd3e6, 0.0055);
const cam = new THREE.PerspectiveCamera(70, 1, 0.05, 900);
cam.rotation.order = 'YXZ';
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.castShadow = true;
scene.add(sun);
scene.add(sun.target);

const SHADOW_TYPES = [THREE.BasicShadowMap, THREE.PCFShadowMap, THREE.PCFSoftShadowMap];
function shadowQuality() {
  const type = SHADOW_TYPES[Q.soft];
  if (renderer.shadowMap.type !== type) {
    renderer.shadowMap.type = type;
    scene.traverse((o) => {
      for (const m of [].concat(o.material || [])) m.needsUpdate = true;
    });
  }
  if (sun.shadow.mapSize.x !== Q.shadow) {
    sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    if (sun.shadow.map) sun.shadow.map.dispose();
    sun.shadow.map = null;
  }
}
shadowQuality();
onGfx((key) => key === 'quality' && shadowQuality());

export { cam, cv, renderer, scene, sun };
