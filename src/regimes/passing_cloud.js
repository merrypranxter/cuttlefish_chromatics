// passing_cloud.js
// Regime 0 — dark bands sweep across the mantle to mesmerize prey.
// Driver B (passing cloud) dominant; slight Driver A jitter for organic feel.

import * as THREE from 'three';

export const PASSING_CLOUD = {
  id:   0,
  name: 'passing cloud',

  // Driver weights
  wA: 0.15,  // subtle FN flicker
  wB: 0.85,  // dominant cloud sweep
  wC: 0.00,

  // Passing-cloud parameters
  cloudDir:   new THREE.Vector2(1.0, 0.05), // head → tail
  cloudSpeed: 1.5,
  cloudFreq:  3.0,
  cloudCount: 2.5,   // overlapping waves give the hypnotic look

  // FN — low amplitude jitter only
  fnI:       0.03,
  fnEpsilon: 0.06,

  disruptiveBias: 0.05,
};
