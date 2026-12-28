// Unlit canvas signs are dimmed after dark (world/sky.js calls setSignLight).
const signs = [];
let level = 1;
export const dimAtNight = (m) => {
  m.color.setScalar(level);
  signs.push(m);
};
export function setSignLight(v) {
  if (Math.abs(v - level) < 0.02) return;
  level = v;
  for (const m of signs) m.color.setScalar(v);
}
