// Entity sandbox: sandbox.html?e=<entity-id> spawns one entity on an empty floor with the normal
// player controls (walk, punch, slap, throw) plus buttons to hit / break / reset it.
// Used by agents while building an entity and by tests/entities.spec.js.
import './style.css';
import * as THREE from 'three';
import { updActors } from './core/actors.js';
import { anchor, hasAnchor } from './core/anchors.js';
import { sf } from './core/builders.js';
import { attack } from './core/combat.js';
import { ctx } from './core/ctx.js';
import { breakEntity, hurt } from './core/damage.js';
import { debris, updDebris } from './core/debris.js';
import { $ } from './core/dom.js';
import { cam, renderer, scene } from './core/engine.js';
import { emitters, stepParticles } from './core/particles.js';
import { RAGS, physInit, stepPhys } from './core/physics.js';
import { ENTITY_DEFS, INSTANCES, loadEntityDefs, spawn, updEntities } from './core/registry.js';
import { adapt } from './core/gfx.js';
import { resize } from './core/resize.js';
import { GUN, primary, reload, secondary, setWeapon, updWeapon } from './player/weapons.js';
import { renderScore, score } from './core/score.js';
import { ACTORS, state } from './core/state.js';
import { updPlayer } from './player/hands.js';
import { HELD, buy } from './player/held.js';
import { P, update } from './player/player.js';
import { throwItem } from './player/throwing.js';
import { placePop } from './ui/hud.js';
import { updCull } from './core/cull.js';
import { renderFrame } from './core/post.js';
import { SURF, SurfaceMaterial } from './core/surface.js';
import { updSky } from './world/sky.js';
import './world/build.js'; // registers the zones' anchors (the world itself is not built here)

const params = new URLSearchParams(location.search);

function floor() {
  const g = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new SurfaceMaterial({ color: 0xc9c5bd, kind: SURF.PAVING }),
  );
  g.rotation.x = -Math.PI / 2;
  g.receiveShadow = true;
  scene.add(g);
  const grid = new THREE.GridHelper(60, 60, 0x9a958c, 0xbab5ab);
  grid.position.y = 0.005;
  scene.add(grid);
  sf(-30, 30, -30, 30, 0);
}

/** Spawn `id` at the origin, keeping any extra fields its first anchor carries (sizes etc.). */
function spawnHere(id) {
  const def = ENTITY_DEFS.get(id);
  const s = def.spawns[0];
  const name = typeof s === 'string' ? s : s && s.anchor;
  const base = name && hasAnchor(name) ? { ...anchor(name), ...(typeof s === 'object' ? s : {}) } : {};
  return spawn(ctx, id, { ...base, anchor: undefined, x: 0, y: 0, z: 0, facing: 0 });
}

let self = null;
function info() {
  const el = $('sbx-info');
  if (!self) return (el.textContent = 'no entity');
  el.textContent =
    `${self.id} · hp ${Number.isFinite(self.hpMax) ? self.hp.toFixed(1) + '/' + self.hpMax : '∞'}` +
    ` · stage ${self.stage}${self.broken ? ' · BROKEN' : ''} · bill ₹${Math.round(score.bill)}`;
}

function toolbar(ids, current) {
  const pick = $('sbx-pick');
  pick.innerHTML = ids.map((i) => `<option${i === current ? ' selected' : ''}>${i}</option>`).join('');
  pick.addEventListener('change', () => (location.search = '?e=' + pick.value));
  $('sbx').addEventListener('click', (e) => {
    const a = e.target.dataset && e.target.dataset.sbx;
    if (!a) return;
    if (a === 'reset') location.reload();
    if (!self) return;
    if (a === 'punch') {
      P.yaw = Math.atan2(-(self.x - P.x), -(self.z - P.z));
      attack('punch');
    }
    if (a === 'hit') hurt(self, { kind: 'punch', power: 1, by: 'player', dir: [0, 0, -1] });
    if (a === 'break') breakEntity(self, { kind: 'script', power: 1, by: 'script', dir: [0, 0, -1] });
  });
}

let last = performance.now();
function frame(t) {
  const real = (t - last) / 1000,
    dt = Math.min(0.05, real);
  last = t;
  if (adapt(real)) resize();
  update(Math.min(0.1, real)); // you keep your pace on slow devices; the world may slow down
  updWeapon(dt);
  updPlayer(dt, t / 1000, P.sit ? 0 : P.mv || 0);
  updActors(dt);
  updEntities(ctx, dt);
  stepPhys(dt);
  updDebris(dt);
  placePop();
  emitters(dt);
  stepParticles(dt);
  info();
  updCull(dt);
  updSky(dt);
  renderFrame();
  requestAnimationFrame(frame);
}

setTimeout(() => {
  floor();
  physInit();
  loadEntityDefs();
  const ids = [...ENTITY_DEFS.keys()].sort();
  const id = params.get('e') || ids[0];
  toolbar(ids, id);
  try {
    if (!ENTITY_DEFS.has(id)) throw new Error(`unknown entity "${id}"`);
    self = spawnHere(id);
  } catch (e) {
    console.error(`[entity ${id}] failed to spawn in the sandbox:`, e);
  }
  const size = self ? self.box.getSize(new THREE.Vector3()) : new THREE.Vector3(1, 1, 1);
  P.x = 0;
  P.y = 0;
  P.z = self && self.def.kind === 'person' ? 1.3 : Math.max(2.2, size.z / 2 + 1.6); // within punch reach
  P.yaw = 0;
  P.pitch = -0.12;
  renderScore();
  resize();
  cam.position.set(P.x, P.y + 1.6, P.z);
  requestAnimationFrame(frame);
  window.__dbg = {
    P,
    ctx,
    state,
    score,
    debris,
    RAGS,
    ACTORS,
    HELD,
    ENTITY_DEFS,
    INSTANCES,
    get self() {
      return self;
    },
    attack,
    buy,
    throwItem,
    hurt,
    breakEntity,
    GUN,
    setWeapon,
    primary,
    secondary,
    reload,
    renderer,
    ready: true,
  };
  const go = $('go');
  go.disabled = false;
  go.textContent = 'Start sandbox';
  go.addEventListener('click', () => {
    $('start').style.display = 'none';
    try {
      state.AC2 = new (window.AudioContext || window.webkitAudioContext)();
    } catch (_) {}
  });
}, 30);
