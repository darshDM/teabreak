// Market lane zone: the row of shop-houses across the main road (z 37..47, facing the road).
// Mobile, xerox and sweets shops are walk-in; every shop publishes anchors (front, keeper,
// counter; walk-ins also inside, shelf, back) as market.<kind>.<spot>, e.g. market.swt.counter.
// Shop kinds: med mob xer swt kir sal bak food (see SHOPKIND in ../props.js).
import { apt } from '../props.js';

function buildMarket() {
  apt(-40, 42, 14, 10, 5, 0xf3d9a4, 0, -1);
  apt(-23, 42, 14, 10, 6, 0xa8d5e2, 0, -1, ['med', 'mob', 'xer']);
  apt(-6, 42, 14, 10, 4, 0xf4b6a6, 0, -1, ['swt', 'kir', 'sal']);
  apt(11, 42, 14, 10, 5, 0xc8e6a0, 0, -1, ['bak', 'food']);
  apt(28, 42, 14, 10, 6, 0xe8c3e0, 0, -1);
  apt(45, 42, 14, 10, 4, 0xf0e6d2, 0, -1);
}

export { buildMarket };
