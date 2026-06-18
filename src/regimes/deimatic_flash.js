// deimatic_flash.js
// Regime 2 — startle display: dark eye-rings bloom, paired spots flash.
// This regime is SCRIPTED (transient envelope) rather than a steady-state field.
//
// The envelope is: attack (~120 ms), hold, exponential decay.
// Call DeimaticFlash.trigger() to start the sequence.
// The u_deimaticEnvelope uniform on the chromatophore shader drives the
// warning-palette override.

import * as THREE from 'three';

export const DEIMATIC_FLASH_REGIME = {
  id:   2,
  name: 'deimatic flash',

  // Steady-state drivers while the flash holds
  wA: 0.0,
  wB: 0.0,
  wC: 0.0,  // control field suppressed; activation driven by the scripted envelope

  disruptiveBias: 0.95,

  cloudDir:   new THREE.Vector2(0.0, 1.0),
  cloudSpeed: 0.0,
  cloudFreq:  0.0,
  cloudCount: 1.0,

  fnI:       0.0,
  fnEpsilon: 0.0,
};

/**
 * DeimaticFlash — scripted deimatic envelope manager.
 * Inject into your render loop to drive u_deimaticEnvelope on the
 * CuttlefishChromatics material.
 */
export class DeimaticFlash {
  /**
   * @param {object} opts
   * @param {number} opts.attackMs  — rise time in ms  (default 120)
   * @param {number} opts.holdMs    — plateau in ms    (default 400)
   * @param {number} opts.decayMs   — tail in ms       (default 800)
   */
  constructor({ attackMs = 120, holdMs = 400, decayMs = 800 } = {}) {
    this.attackMs = attackMs;
    this.holdMs   = holdMs;
    this.decayMs  = decayMs;
    this._startTime = null;
    this._active    = false;
  }

  /** Trigger a new flash (resets if already in progress). */
  trigger() {
    this._startTime = performance.now();
    this._active    = true;
  }

  /** @returns {boolean} */
  get isActive() { return this._active; }

  /**
   * Evaluate the current envelope value [0..1].
   * Call this each frame and upload the result to u_deimaticEnvelope.
   * @returns {number} 0 when the flash has finished
   */
  evaluate() {
    if (!this._active) return 0.0;

    const elapsed = performance.now() - this._startTime;

    if (elapsed < this.attackMs) {
      // Linear attack
      return elapsed / this.attackMs;
    } else if (elapsed < this.attackMs + this.holdMs) {
      // Plateau
      return 1.0;
    } else {
      // Exponential decay
      const t = (elapsed - this.attackMs - this.holdMs) / this.decayMs;
      const v = Math.exp(-3.0 * t);
      if (v < 0.01) {
        this._active = false;
        return 0.0;
      }
      return v;
    }
  }
}
