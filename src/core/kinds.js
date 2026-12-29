// What loose things are made of. Every prop record (core/builders.js pend / loose) takes its defaults here.
//   value  ₹ on the damage bill    mass  kg
//   hp     only for heavy things: hits until they give way (without hp they fly at the first hit)
//   end    what happens then: 'tumble' (rolls away), 'topple' (falls over from its foot), 'burst' (to pieces)
//   fx     'metal' | 'wood' | 'leaf' | 'plastic': sound and what flies off
export const KINDS = {
  // office
  monitor: { value: 9000 },
  keyboard: { value: 800 },
  chair: { value: 4500 },
  plant: { value: 1200 },
  tiffin: { value: 250 },
  bottle: { value: 40 },
  glass: { value: 60 },
  paper: { value: 5 },
  // street: light
  bin: { value: 300, mass: 7 },
  stool: { value: 350, mass: 4 },
  cycle: { value: 6500, mass: 14 },
  sack: { value: 900, mass: 14 },
  cone: { value: 400, mass: 3 },
  // street: heavy
  car: { value: 180000, mass: 700, hp: 5, end: 'tumble', fx: 'metal', name: 'Gaadi' },
  auto: { value: 90000, mass: 350, hp: 4, end: 'tumble', fx: 'metal', name: 'Auto' },
  scooter: { value: 25000, mass: 95, hp: 2, end: 'tumble', fx: 'metal', name: 'Scooter' },
  cart: { value: 14000, mass: 80, hp: 3, end: 'burst', fx: 'wood', name: 'Thela' },
  bench: { value: 3500, mass: 40, hp: 2, end: 'burst', fx: 'wood' },
  desk: { value: 2500, mass: 25, hp: 2, end: 'burst', fx: 'wood' },
  sofa: { value: 22000, mass: 45, hp: 2, end: 'tumble', fx: 'wood' },
  goods: { value: 2500, mass: 10, hp: 1, end: 'burst', fx: 'plastic' },
  machine: { value: 45000, mass: 90, hp: 3, end: 'tumble', fx: 'metal' },
  lamp: { value: 12000, mass: 60, hp: 3, end: 'topple', fx: 'metal', name: 'Lamp post' },
  pole: { value: 35000, mass: 400, hp: 5, end: 'topple', fx: 'metal', name: 'Khamba' },
  tree: { value: 5000, mass: 300, hp: 4, end: 'topple', fx: 'leaf', name: 'Ped' },
  board: { value: 6000, mass: 30, hp: 2, end: 'topple', fx: 'wood' },
  hoard: { value: 30000, mass: 200, hp: 4, end: 'topple', fx: 'metal', name: 'Hoarding' },
  shelter: { value: 60000, mass: 200, hp: 4, end: 'burst', fx: 'metal', name: 'Bus stop' },
  play: { value: 18000, mass: 60, hp: 3, end: 'topple', fx: 'metal' },
  tank: { value: 9000, mass: 80, hp: 3, end: 'burst', fx: 'plastic', name: 'Paani ki tanki' },
};
