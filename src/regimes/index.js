// index.js — re-exports all display regime presets
export { PASSING_CLOUD }         from './passing_cloud.js';
export { DISRUPTIVE_ARMOR }      from './disruptive_armor.js';
export { DEIMATIC_FLASH_REGIME, DeimaticFlash } from './deimatic_flash.js';
export { AMBIENT_MIMIC }         from './ambient_mimic.js';
export { ZEBRA_AGONISTIC }       from './zebra_agonistic.js';
export { STIPPLE_DRIFT }         from './stipple_drift.js';

// Ordered array for convenient regime[n] access
import { PASSING_CLOUD }    from './passing_cloud.js';
import { DISRUPTIVE_ARMOR } from './disruptive_armor.js';
import { DEIMATIC_FLASH_REGIME } from './deimatic_flash.js';
import { AMBIENT_MIMIC }    from './ambient_mimic.js';
import { ZEBRA_AGONISTIC }  from './zebra_agonistic.js';
import { STIPPLE_DRIFT }    from './stipple_drift.js';

export const REGIMES = [
  PASSING_CLOUD,
  DISRUPTIVE_ARMOR,
  DEIMATIC_FLASH_REGIME,
  AMBIENT_MIMIC,
  ZEBRA_AGONISTIC,
  STIPPLE_DRIFT,
];
