// Shared registries (arrays filled while building the world) and shared mutable state.

const LIFTDOORS = [];
const NPCS = [],
  SMOKERS = [],
  STEAMS = [],
  PEOPLE = [],
  ACTORS = [],
  IM = {};
let clockMeshes = [];

/** Shared mutable game state: values written from more than one module live here. */
export const state = {
  TAPRI: null,
  SCRG: null,
  SEAT: null,
  myScreen: null,
  CABIN: null,
  LIFT: null,
  useL: false,
  useR: false,
  AC2: null,
  ATK: null,
  atkCool: 0,
};

export { ACTORS, IM, LIFTDOORS, NPCS, PEOPLE, SMOKERS, STEAMS, clockMeshes };
