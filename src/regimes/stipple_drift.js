// stipple_drift.js
// Regime 5 — fine shimmer, resting sand-match, the idle animation.
// Driver A only at low amplitude and very slow evolution.

import * as THREE from 'three';

export const STIPPLE_DRIFT = {
  id:   5,
  name: 'stipple drift',

  // Driver weights — FN only, low amplitude
  wA: 1.0,
  wB: 0.0,
  wC: 0.0,

  cloudDir:   new THREE.Vector2(1.0, 0.0),
  cloudSpeed: 0.0,
  cloudFreq:  0.0,
  cloudCount: 1.0,

  disruptiveBias: 0.0,

  // FN — very low drive, slow recovery → fine spontaneous mottle
  fnI:       0.02,
  fnEpsilon: 0.04,
  fnD:       0.5,   // reduced diffusion → finer speckle
};
