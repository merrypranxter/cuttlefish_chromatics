// ambient_mimic.js
// Regime 3 — adaptive camouflage: solves for the scene in real-time.
// Driver C dominant; disruptiveBias is adaptive (set dynamically from
// edge density of the background — see CuttlefishChromatics.analyseBackground()).

import * as THREE from 'three';

export const AMBIENT_MIMIC = {
  id:   3,
  name: 'ambient mimic',

  // Driver weights
  wA: 0.10,   // faint organic flicker to prevent perfectly static output
  wB: 0.00,
  wC: 0.90,   // camo match dominates

  disruptiveBias: 0.2,  // start low; dynamically updated from background analysis

  cloudDir:   new THREE.Vector2(1.0, 0.0),
  cloudSpeed: 0.0,
  cloudFreq:  0.0,
  cloudCount: 1.0,

  // FN — minimal spontaneous mottle
  fnI:       0.02,
  fnEpsilon: 0.05,
};
