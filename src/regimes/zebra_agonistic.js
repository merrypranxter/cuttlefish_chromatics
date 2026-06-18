// zebra_agonistic.js
// Regime 4 — intense male display: bold transverse stripes + dark face.
// Driver B at high frequency for the zebra striping pattern.

import * as THREE from 'three';

export const ZEBRA_AGONISTIC = {
  id:   4,
  name: 'zebra agonistic',

  // Driver weights
  wA: 0.10,
  wB: 0.90,  // high-freq cloud for dense zebra bands
  wC: 0.00,

  // High-frequency transverse (dorso-ventral) stripes
  cloudDir:   new THREE.Vector2(0.05, 1.0),  // roughly mantle-perpendicular
  cloudSpeed: 0.15,  // nearly static — stripes are held, not sweeping
  cloudFreq:  7.5,   // dense striping
  cloudCount: 1.0,

  disruptiveBias: 0.6,

  // FN — moderate flicker for edge sharpness
  fnI:       0.08,
  fnEpsilon: 0.09,
};
