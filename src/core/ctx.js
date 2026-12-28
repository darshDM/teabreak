// ctx: the one object entities get. It is the stable API between entity files and the engine,
// so entity authors never import engine internals directly. Add to it in a `core` ticket only.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { actorFrom, gait, makeBody, makeStars } from './actors.js';
import { anchor, anchors } from './anchors.js';
import { playClip, thud } from './audio.js';
import { col, cols } from './builders.js';
import { floorUnder, hitsS } from './collision.js';
import { breakEntity, hurt } from './damage.js';
import { debris } from './debris.js';
import { cam, scene } from './engine.js';
import { R, lerp, pick } from './math.js';
import { UB, gb, gc, gr, matc } from './mesh.js';
import { emit } from './particles.js';
import { PW, disableCollider } from './physics.js';
import { say2 } from './reactions.js';
import { distTo, refreshBounds } from './registry.js';
import { relieve, score } from './score.js';
import { sfx } from './sfx.js';
import { state } from './state.js';
import { canvasPlane, sign } from './textures.js';
import { P } from '../player/player.js';
import { pop, toast } from '../ui/hud.js';
import { BOSSA, setBoss } from '../world/boss.js';
import { SurfaceMaterial } from './surface.js';

const glassMats = {};

/** @type {import('./types').Ctx} */
export const ctx = {
  THREE,
  CANNON,
  get scene() {
    return scene;
  },
  get cam() {
    return cam;
  },
  /** cannon-es world (null if physics failed to start) */
  get world() {
    return PW;
  },
  /** the player: x, y (feet), z, yaw, pitch, sit ... */
  get player() {
    return P;
  },
  rng: {
    /** deterministic 0..1 (use for layout); use Math.random() for effects */
    R: () => R(),
    pick: (a) => pick(a),
    lerp: (a, b, t) => lerp(a, b, t),
  },
  now: () => performance.now() / 1000,
  anchor: (n) => anchor(n),
  anchors: (p) => anchors(p),

  mesh: {
    /** Add a box to parent (usually self.group) in local metres: centre x,y,z, size w,h,d. bright = unlit. */
    box: (parent, x, y, z, w, h, d, color, bright) => gb(parent, x, y, z, w, h, d, color, bright),
    /** rounded box (soft corners), same arguments as box */
    round: (parent, x, y, z, w, h, d, color, kind) => gr(parent, x, y, z, w, h, d, color, kind),
    /** cylinder: centre, radius, length, axis 'x' | 'y' | 'z' */
    cyl: (parent, x, y, z, r, len, axis, color, kind) => gc(parent, x, y, z, r, len, axis, color, kind),
    /** cached textured material for a colour (unlit when bright); the colour picks the texture */
    mat: (color, bright) => matc(color, bright),
    get unitBox() {
      return UB;
    },
    /** see-through glass material (cached by opacity) */
    glass: (opacity = 0.3, color = 0x9fd0ef) =>
      glassMats[opacity + ':' + color] ||
      (glassMats[opacity + ':' + color] = new SurfaceMaterial({
        color,
        glass: true,
        box: true,
        opacity,
        side: THREE.DoubleSide,
      })),
    /** a flat text sign (plane mesh, already in the scene: re-parent it with group.add) */
    sign: (text, w, h, bg, fg) => sign(text, w, h, bg, fg),
    /** a plane drawn with a 2D canvas: draw(g, W, H) */
    canvas: (cw, ch, w, h, draw, opts) => canvasPlane(cw, ch, w, h, draw, opts),
  },

  /**
   * Add a solid collider (player + walkers + physics) in the entity's LOCAL space. Returns its index.
   * Colliders are removed automatically when the entity breaks (unless keepCollidersOnBreak).
   */
  collider(self, x0, x1, y0, y1, z0, z1) {
    const c = Math.cos(self.yaw),
      s = Math.sin(self.yaw);
    const W = (x, z) => [self.x + x * c + z * s, self.z - x * s + z * c];
    const p = [W(x0, z0), W(x1, z1), W(x0, z1), W(x1, z0)];
    const xs = p.map((q) => q[0]),
      zs = p.map((q) => q[1]);
    // colliders are axis-aligned boxes, so keep entity facings to multiples of 90 degrees
    const ci = col(
      Math.min(...xs),
      Math.max(...xs),
      self.y + y0,
      self.y + y1,
      Math.min(...zs),
      Math.max(...zs),
    );
    cols[ci].owner = self;
    self.colliders.push(ci);
    return ci;
  },
  removeColliders(self) {
    for (const ci of self.colliders) disableCollider(ci);
  },
  /** local (entity) point -> world {x,y,z} */
  toWorld(self, x, y, z) {
    const c = Math.cos(self.yaw),
      s = Math.sin(self.yaw);
    return { x: self.x + x * c + z * s, y: self.y + y, z: self.z - x * s + z * c };
  },
  /** world centre of the entity's bounding box {x,y,z} (handy for sfx / particles) */
  center(self) {
    const c = self.box.getCenter(new THREE.Vector3());
    return { x: c.x, y: c.y, z: c.z };
  },
  refreshBounds: (self) => refreshBounds(self),
  /** metres from the player (eye level) to the entity's bounding box */
  distToPlayer: (self) => distTo(self, P.x, P.y + 1.6, P.z),
  /** would a person standing on floor y at x,z bump into a wall/collider? */
  blocked: (x, z, y) => hitsS(x, z, y),
  /** height of the walkable floor under x,z (below y) */
  floorAt: (x, z, y = 99) => floorUnder(x, y, z),

  hurt: (self, hit) => hurt(self, hit),
  breakEntity: (self, hit) => breakEntity(self, hit),

  get debris() {
    return debris;
  },
  get sfx() {
    return sfx;
  },
  /** particles: emit(x,y,z, vx,vy,vz, size, grow, life, alpha, shade, [r,g,b], gravity, floorY) */
  emit: (...a) => emit(...a),
  audio: {
    /** play a clip url at a world position [x,y,z] */
    clip: (url, pos, opts) => playClip(url, pos, opts),
    thud: (kind) => thud(kind),
    get ready() {
      return !!state.AC2;
    },
  },
  hud: {
    toast: (text) => toast(text),
    /** yellow speech pop over an actor, or over a point {x, b(floor y), z} */
    pop: (who, text) => pop(who.root ? who : { x: who.x, b: who.b ?? who.y ?? 0, z: who.z, st: 'ok' }, text),
  },
  score: {
    relieve: (stress, rupees, what) => relieve(stress, rupees, what),
    get stress() {
      return score.stress;
    },
    get bill() {
      return score.bill;
    },
  },

  people: {
    /**
     * Create an animated person (an actor) for a `person` entity. Core combat already handles
     * hit / knock-down / ragdoll for actors; the entity adds behaviour in update() and lines in onHit().
     * colors: { sh shirt, pa pants, sk skin, hr hair, longH? }   look: { wide, noBadge, bald, boss, tie }
     */
    actor(self, { colors, look = {}, extra, hp = 2, at } = {}) {
      const a0 = at || self.at;
      const parts = makeBody(colors, { ...look, extra });
      const a = actorFrom(parts, a0.x, a0.y || 0, a0.z, a0.facing || 0, hp, colors, look);
      a.entity = self;
      makeStars(a);
      return a;
    },
    /** play a reaction line from data/reactions.js (group like 'boss', id like 'b6') and return its text */
    say: (actor, group, id) => say2(actor, group, id),
    get boss() {
      return BOSSA;
    },
    setBoss: (a) => setBoss(a),
    /** walk / run pose: ph = stride phase (2π per two steps), k = 0 stand, 1 walk, 1.6 run */
    gait: (actor, ph, k) => gait(actor, ph, k),
  },
};
