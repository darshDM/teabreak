// Shared environment uniforms: one object, referenced by every surface material and the sky, so the
// time of day, clouds, fog, wetness, reflections and lamps change everywhere at once.
// world/sky.js writes them each frame; core/surface.js and world/sky.js read them in shaders.
import * as THREE from 'three';

export const LAMPS = 4; // slot 0 is the muzzle flash, 1..3 the nearest street lamps

const u = (value) => ({ value });
export const ENV = {
  uTime: u(0),
  uSunDir: u(new THREE.Vector3(0.4, 0.8, 0.3).normalize()), // towards the sun (or the moon at night)
  uSunCol: u(new THREE.Color(2.6, 2.4, 2.1)),
  uZenith: u(new THREE.Color(0.12, 0.3, 0.72)),
  uHorizon: u(new THREE.Color(0.6, 0.75, 0.9)),
  uGround: u(new THREE.Color(0.3, 0.27, 0.22)),
  uNight: u(0),
  uCover: u(0.45), // cloud cover
  uPanic: u(0), // 1 right after a gunshot: people around uPanicPos duck
  uPanicPos: u(new THREE.Vector3()),
  uFog: u(0.0055), // fog density per metre at ground level
  uWet: u(0.25), // 0 dry .. 1 just rained
  uIndoor: u(0), // 1 while the player is inside the tower (the shadow map then holds the ceiling light)
  uFloorY: u(0), // floor height the ceiling-light shadow map was made for
  uCube: u(null), // reflection cube of the surroundings
  uCubePos: u(new THREE.Vector3()),
  uCubeMip: u(5),
  uLampPos: u(Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 1))), // xyz, range
  uLampCol: u(Array.from({ length: LAMPS }, () => new THREE.Vector3())),
  uTex: u(null), // surface texture array (surface.js)
  uNoise: u(null), // tileable cloud/stain noise (surface.js)
};

/** GLSL shared by the surface shader and the sky dome (all colours linear until toScreen). */
export const ENV_GLSL = /* glsl */ `
uniform float uTime, uNight, uCover, uFog, uWet, uIndoor, uFloorY;
uniform vec3 uSunDir, uSunCol, uZenith, uHorizon, uGround;
uniform sampler2D uNoise;
vec3 toLin(vec3 c){ return pow(max(c, 0.0), vec3(2.2)); }
// filmic curve + gamma: materials write display colours, so unlit signs and screens need no conversion
vec3 toScreen(vec3 x){
  x *= 0.82;
  x = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  return pow(x, vec3(1.0 / 2.2));
}
vec3 fogTint(vec3 dir){
  float s = pow(max(dot(dir, uSunDir), 0.0), 6.0);
  return mix(uHorizon, uHorizon * 0.7 + uSunCol * 0.2, s * 0.6);
}
`;
