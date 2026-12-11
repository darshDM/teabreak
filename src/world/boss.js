// Khanna sir, the delivery manager. He is now an entity (src/entities/people/boss-khanna.js);
// this module only keeps a handle to his actor for older systems (greeting, throw reactions).
let BOSSA = null;
function setBoss(a) {
  BOSSA = a;
}

export { BOSSA, setBoss };
