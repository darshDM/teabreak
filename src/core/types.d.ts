// Types for the entity contract (editor hints only; the game is plain JS).
// See docs/ENTITY_GUIDE.md for the full guide.
import type * as THREE_NS from 'three';
import type * as CANNON_NS from 'cannon-es';

export type Vec3Arr = [number, number, number];
export type XYZ = { x: number; y: number; z: number };

/** A named spot published by a zone (src/world/zones/*.js). */
export interface Anchor {
  name: string;
  zone: string;
  x: number;
  /** floor height (ground 0, office floor k = 4k) */
  y: number;
  z: number;
  /** yaw: 0 faces +z (road), Math.PI faces -z, Math.PI/2 faces +x. Multiples of 90°. */
  facing: number;
  [extra: string]: any;
}

export type HitKind = 'punch' | 'slap' | 'kick' | 'throw' | 'shot' | 'impact' | 'script';

export interface Hit {
  kind: HitKind;
  /** 1 = a normal punch. impacts use the impact speed. */
  power: number;
  /** damage to apply instead of BASE_DAMAGE[kind] * power */
  amount?: number;
  /** unit direction of the blow (world) */
  dir?: Vec3Arr;
  /** world point that was hit, when known */
  point?: XYZ | null;
  by: 'player' | 'throw' | 'physics' | 'script' | string;
  /** person hits: true when this hit knocked them down */
  down?: boolean;
  /** throws: 'chai' | 'cig' */
  item?: string;
}

export interface Interaction {
  id: string;
  label: string | ((ctx: Ctx, self: Entity) => string);
  run: (ctx: Ctx, self: Entity) => void;
  /** only offer when this returns true */
  when?: (ctx: Ctx, self: Entity) => boolean;
  /** metres from the entity's bounding box (default 1.4) */
  range?: number;
  /** still offer after the entity is broken */
  whenBroken?: boolean;
}

export interface EntityDef {
  /** kebab-case, unique, matches the file name */
  id: string;
  kind: 'object' | 'person';
  name?: string;
  /** short label used in the "X toot gaya!" toast when it breaks */
  label?: string;
  zone?: string;
  /** anchor names (or { anchor, ...overrides }) to spawn at when the game boots */
  spawns?: Array<string | ({ anchor: string } & Record<string, any>)>;
  /** hit points. punch = 1, slap = 0.6. Infinity = unbreakable */
  hp?: number;
  /** hp fractions where the look changes, e.g. [0.66, 0.33] -> stages 1 and 2 */
  stages?: number[];
  /** ₹ added to the damage bill when it breaks */
  value?: number;
  /** ₹ per damaging hit (default 2% of value) */
  hitValue?: number;
  /** stress removed when it breaks / when a person goes down */
  relief?: number;
  /** stress removed per damaging hit */
  hitRelief?: number;
  /** true, or a toast string: the player cannot hit it (animals, chaiwala, tapri gang) */
  noHit?: boolean | string;
  /** keep colliders after breaking (e.g. a dented car is still solid) */
  keepCollidersOnBreak?: boolean;
  /** keep taking hits after breaking */
  hitWhenBroken?: boolean;
  /** update() only runs while the player is within this many metres (default 45) */
  activeRange?: number;
  interact?: Interaction[];

  build(ctx: Ctx, self: Entity, at: Anchor): void;
  update?(ctx: Ctx, self: Entity, dt: number): void;
  onHit?(ctx: Ctx, self: Entity, hit: Hit): void;
  onStage?(ctx: Ctx, self: Entity, stage: number, hit: Hit): void;
  onBreak?(ctx: Ctx, self: Entity, hit: Hit): void;
  /** custom damage per hit (default BASE_DAMAGE[kind] * power) */
  damage?(hit: Hit, self: Entity): number;
}

export interface Entity {
  uid: number;
  id: string;
  def: EntityDef;
  at: Anchor;
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** everything the entity draws goes in here (positioned at the anchor, rotated by facing) */
  group: THREE_NS.Group;
  hp: number;
  hpMax: number;
  stage: number;
  broken: boolean;
  alive: boolean;
  /** your own state lives here */
  data: Record<string, any>;
  colliders: number[];
  /** seconds since spawn (while active) */
  t: number;
  box: THREE_NS.Box3;
  lastHit?: Hit;
  /** per-instance price: set it in build() to override def.value (e.g. glass scaled by size) */
  value?: number;
}

export interface Ctx {
  THREE: typeof THREE_NS;
  CANNON: typeof CANNON_NS;
  readonly scene: THREE_NS.Scene;
  readonly cam: THREE_NS.PerspectiveCamera;
  readonly world: CANNON_NS.World | null;
  readonly player: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    sit: any;
    [k: string]: any;
  };
  rng: { R(): number; pick<T>(a: T[]): T; lerp(a: number, b: number, t: number): number };
  now(): number;
  anchor(name: string): Anchor;
  anchors(prefix?: string): Anchor[];
  mesh: {
    /** rounded box */
    round(
      parent: THREE_NS.Object3D,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
      kind?: number,
    ): THREE_NS.Mesh;
    cyl(
      parent: THREE_NS.Object3D,
      x: number,
      y: number,
      z: number,
      r: number,
      len: number,
      axis: 'x' | 'y' | 'z',
      color: number,
      kind?: number,
    ): THREE_NS.Mesh;
    box(
      parent: THREE_NS.Object3D,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
      bright?: boolean,
    ): THREE_NS.Mesh;
    mat(color: number, bright?: boolean): THREE_NS.Material;
    readonly unitBox: THREE_NS.BoxGeometry;
    glass(opacity?: number, color?: number): THREE_NS.Material;
    sign(text: string, w: number, h: number, bg: string | null, fg: string): THREE_NS.Mesh;
    canvas(
      cw: number,
      ch: number,
      w: number,
      h: number,
      draw: (g: CanvasRenderingContext2D, W: number, H: number) => void,
      opts?: { tr?: boolean; ds?: boolean },
    ): THREE_NS.Mesh;
  };
  collider(self: Entity, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): number;
  removeColliders(self: Entity): void;
  toWorld(self: Entity, x: number, y: number, z: number): XYZ;
  center(self: Entity): XYZ;
  refreshBounds(self: Entity): void;
  distToPlayer(self: Entity): number;
  blocked(x: number, z: number, y: number): boolean;
  floorAt(x: number, z: number, y?: number): number;
  hurt(self: Entity, hit: Partial<Hit>): boolean;
  breakEntity(self: Entity, hit?: Partial<Hit>): void;
  readonly debris: {
    shatter(
      c: XYZ,
      w: number,
      h: number,
      yaw: number,
      o?: { count?: number; dir?: Vec3Arr; power?: number; color?: number },
    ): void;
    explode(
      group: THREE_NS.Object3D,
      o?: {
        dir?: Vec3Arr;
        power?: number;
        cap?: number;
        kind?: string;
        keep?: (m: THREE_NS.Mesh) => boolean;
      },
    ): void;
    chunks(
      x: number,
      y: number,
      z: number,
      n?: number,
      color?: number | number[],
      o?: { power?: number; dir?: Vec3Arr; size?: number; kind?: string },
    ): void;
    sparks(x: number, y: number, z: number, n?: number): void;
    smoke(x: number, y: number, z: number, n?: number): void;
    spill(
      x: number,
      floorY: number,
      z: number,
      o?: { color?: number; radius?: number; height?: number; opacity?: number; slippery?: boolean },
    ): void;
    paper(x: number, y: number, z: number, vel?: Vec3Arr): void;
    count(): number;
  };
  readonly sfx: {
    burst(pos: Vec3Arr | XYZ | null, o?: Record<string, number | string>): void;
    tone(pos: Vec3Arr | XYZ | null, o?: Record<string, number | string>): void;
    glassCrash(pos: Vec3Arr | XYZ, size?: number): void;
    glassCrack(pos: Vec3Arr | XYZ): void;
    crunch(pos: Vec3Arr | XYZ, size?: number): void;
    metalBang(pos: Vec3Arr | XYZ, size?: number): void;
    zap(pos: Vec3Arr | XYZ): void;
    beep(n?: number, freq?: number, pos?: Vec3Arr | XYZ): void;
    whir(sec?: number, pos?: Vec3Arr | XYZ): void;
    /** looping car alarm; call the returned function to stop it */
    alarm(pos: Vec3Arr | XYZ): () => void;
  };
  emit(...args: any[]): void;
  audio: {
    clip(url: string, pos?: Vec3Arr, opts?: any): void;
    thud(kind: string): void;
    readonly ready: boolean;
  };
  hud: { toast(text: string): void; pop(who: any, text: string): void };
  score: {
    relieve(stress: number, rupees: number, what?: string): void;
    readonly stress: number;
    readonly bill: number;
  };
  people: {
    actor(
      self: Entity,
      o: {
        colors: Record<string, number>;
        look?: Record<string, any>;
        extra?: (body: THREE_NS.Object3D, head: THREE_NS.Object3D) => void;
        hp?: number;
        at?: Partial<Anchor>;
      },
    ): any;
    say(actor: any, group: string, id?: string): string;
    /** walk / run pose: ph = stride phase, k = 0 stand, 1 walk, 1.6 run */
    gait(actor: any, ph: number, k: number): void;
    readonly boss: any;
    setBoss(actor: any): void;
  };
}
