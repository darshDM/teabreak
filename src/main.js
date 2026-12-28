// Boot + frame loop. Imports every system and runs them each frame in a fixed order.
import './style.css';
import * as THREE from 'three';
import { PROPLIST } from './core/builders.js';
import { attack } from './core/combat.js';
import { RAGS } from './core/physics.js';
import { ACTORS } from './core/state.js';
import { BOSSA } from './world/boss.js';
import { throwItem } from './player/throwing.js';
import { buy, HELD } from './player/held.js';
import { doAct } from './player/player.js';
import { updActors } from './core/actors.js';
import { ctx } from './core/ctx.js';
import { breakEntity, hurt } from './core/damage.js';
import { debris, updDebris } from './core/debris.js';
import { ENTITY_DEFS, INSTANCES, loadEntityDefs, spawn, spawnAll, updEntities } from './core/registry.js';
import { renderScore, score } from './core/score.js';
import { loadReact, loadVoices } from './core/audio.js';
import { $ } from './core/dom.js';
import { cam, renderer } from './core/engine.js';
import { R, pick } from './core/math.js';
import { emitters, stepParticles } from './core/particles.js';
import { physInit, stepPhys } from './core/physics.js';
import { adapt } from './core/gfx.js';
import { updCull } from './core/cull.js';
import { castBullet } from './core/raycast.js';
import { resize } from './core/resize.js';
import { GUN, primary, reload, secondary, setWeapon, updWeapon } from './player/weapons.js';
import { PEOPLE, clockMeshes, state } from './core/state.js';
import { spawnCleaner, updWet } from './legacy/cleaner.js';
import { updMos } from './legacy/mosquito.js';
import { updPlayer } from './player/hands.js';
import { updItem } from './player/held.js';
import { P, update } from './player/player.js';
import { placePop } from './ui/hud.js';
import { updAmb } from './world/ambience.js';
import { renderFrame } from './core/post.js';
import { updSky } from './world/sky.js';
import { build } from './world/build.js';
import { buildLift, updLift } from './world/lift.js';
import { drawAtlas } from './world/screens.js';
import { updLife, vehicle, walker } from './world/street-life.js';
import { FULL, drawScreen } from './world/your-desk.js';

let last = performance.now(),
  acc = 0,
  accA = 0,
  accC = 0;
function frame(t) {
  const real = (t - last) / 1000,
    dt = Math.min(0.05, real);
  last = t;
  if (adapt(real)) resize();
  update(Math.min(0.1, real)); // you keep your pace on slow devices; the world may slow down
  updWeapon(dt);
  const ts = t / 1000;
  updItem(dt, ts);
  updPlayer(dt, ts, P.sit ? 0 : P.mv || 0);
  updLife(dt, ts);
  updActors(dt);
  updEntities(ctx, dt);
  stepPhys(dt);
  updDebris(dt);
  updMos(dt);
  updWet(dt);
  updAmb(dt);
  updLift(dt);
  placePop();
  emitters(dt);
  stepParticles(dt);
  acc += dt;
  accA += dt;
  accC += dt;
  const near =
    state.SEAT && Math.hypot(P.x - state.SEAT.x, P.z - state.SEAT.z) < 8 && Math.abs(P.y - state.SEAT.b) < 2;
  if (state.myScreen && (P.sit || near) && acc > 0.08) {
    acc = 0;
    if (P.sit) {
      state.myScreen.tabT += 0.08;
      if (state.myScreen.tabT > 14) {
        state.myScreen.tabT = 0;
        state.myScreen.tab = (state.myScreen.tab + 1) % 3;
        if (!state.myScreen.tab) state.myScreen.typed = 0;
      }
    }
    if (state.myScreen.tab == 0) {
      if (state.myScreen.typed < FULL.length) state.myScreen.typed += P.sit ? 2 : 1;
      else if (R() < 0.01) state.myScreen.typed = 0;
    }
    drawScreen(ts);
  }
  if (accA > 0.2 && Math.abs(P.x) < 16 && Math.abs(P.z) < 11) {
    accA = 0;
    drawAtlas(ts, true);
  }
  if (accC > 1) {
    accC = 0;
    for (const m of clockMeshes) {
      const u = m.userData;
      u.draw(u.g, 128, 128);
      u.t.needsUpdate = true;
    }
  }
  if (state.myScreen) state.myScreen.sprite.position.y = state.SEAT.b + 2.2 + Math.sin(t / 400) * 0.08;
  updCull(dt);
  updSky(dt);
  renderFrame();
  requestAnimationFrame(frame);
}
const fontReady = new Promise((r) => setTimeout(r, 30));
fontReady.then(() => {
  try {
    build();
  } catch (err) {
    $('load').textContent = 'Something went wrong while building: ' + err.message;
    console.error(err);
    return;
  }
  state.myScreen.typed = FULL.length;
  drawScreen(0);
  state.myScreen.typed = 0;
  [
    [-30, 23, 1],
    [-12, 23, -1],
    [6, 23, 1],
    [24, 23, -1],
  ].forEach(([x, z, d]) =>
    walker({
      x,
      z,
      dir: d,
      x0: -45,
      x1: 45,
      bag: R() < 0.5 ? pick([0x1f2937, 0x7a1f1f, 0x1d4ed8]) : 0,
    }),
  );
  [
    [-20, 35.6, 1],
    [2, 35.6, -1],
    [18, 35.6, 1],
  ].forEach(([x, z, d]) =>
    walker({
      x,
      z,
      dir: d,
      x0: -44,
      x1: 44,
      sp: 1.1,
    }),
  );
  walker({
    x: -8,
    z: 12.3,
    dir: 1,
    x0: -13,
    x1: 13,
    bag: 0x1f2937,
    sp: 1,
  });
  physInit();
  loadEntityDefs();
  spawnAll(ctx); // every src/entities/** file at its anchors (boss, printer, ...)
  buildLift();
  spawnCleaner();
  vehicle({
    t: 'auto',
    x: -60,
    z: 26.4,
    dir: 1,
    sp: 7,
  });
  vehicle({
    t: 'bike',
    x: 10,
    z: 26.4,
    dir: 1,
    sp: 9,
    c: 0xd64545,
  });
  vehicle({
    t: 'car',
    x: 40,
    z: 29.6,
    dir: -1,
    sp: 10,
    c: 0x3b6fd6,
  });
  vehicle({
    t: 'bike',
    x: -20,
    z: 29.6,
    dir: -1,
    sp: 8,
    c: 0x1f1f1f,
    helmet: 0x1d4ed8,
  });
  vehicle({
    t: 'auto',
    x: -70,
    z: 29.6,
    dir: -1,
    sp: 6,
  });
  renderScore();
  resize();
  cam.position.set(P.x, P.y + 1.6, P.z);
  requestAnimationFrame(frame);
  exposeDebug();
  const go = $('go');
  go.disabled = false;
  go.textContent = 'Clock in';
  $('load').textContent = '';
  go.addEventListener('click', () => {
    $('start').style.display = 'none';
    try {
      state.AC2 = new (window.AudioContext || window.webkitAudioContext)();
      state.AC2.resume && state.AC2.resume();
    } catch (_) {}
    loadVoices();
    loadReact();
    try {
      const el = document.documentElement;
      const p = el.requestFullscreen ? el.requestFullscreen() : null;
      if (p && p.then)
        p.then(
          () =>
            screen.orientation &&
            screen.orientation.lock &&
            screen.orientation.lock('landscape').catch(() => {}),
        ).catch(() => {});
    } catch (_) {}
  });
});

// Test/debug handle used by Playwright specs and agents (window.__dbg). Not part of gameplay.
function exposeDebug() {
  window.__dbg = {
    P,
    attack,
    ACTORS,
    PEOPLE,
    PROPLIST,
    get BOSSA() {
      return BOSSA;
    },
    doAct,
    throwItem,
    buy,
    HELD,
    RAGS,
    state,
    ctx,
    score,
    debris,
    ENTITY_DEFS,
    INSTANCES,
    /** first live instance of an entity id */
    ent: (id) => INSTANCES.find((e) => e.id === id),
    spawn: (id, at) => spawn(ctx, id, at),
    hurt,
    breakEntity,
    GUN,
    setWeapon,
    primary,
    secondary,
    reload,
    renderer,
    castBullet: (o, d) => castBullet(o, d, 140, (a) => new THREE.Vector3(...a)),
  };
}
