// disruptive_armor.js
// Regime 1 — bold high-contrast blocks that shatter the body outline.
// Driver C (camo-match) with high disruptiveBias forces hard edges.

import * as THREE from 'three';

export const DISRUPTIVE_ARMOR = {
  id:   1,
  name: 'disruptive armor',

  // Driver weights
  wA: 0.05,
  wB: 0.00,
  wC: 0.95,  // camo-match with high disruptive bias

  disruptiveBias: 0.85,  // snap toward edge map → hard blocks

  cloudDir:   new THREE.Vector2(1.0, 0.0),
  cloudSpeed: 0.0,
  cloudFreq:  0.0,
  cloudCount: 1.0,

  // FN barely running — just enough to prevent total freeze
  fnI:       0.01,
  fnEpsilon: 0.04,
};
