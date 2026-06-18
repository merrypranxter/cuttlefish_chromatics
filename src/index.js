// src/index.js — public API surface
export { CuttlefishChromatics }             from './CuttlefishChromatics.js';
export { ChromatophoreGrid }                from './ChromatophoreGrid.js';
export { ControlField }                     from './ControlField.js';
export { REGIMES, DeimaticFlash,
         PASSING_CLOUD, DISRUPTIVE_ARMOR,
         DEIMATIC_FLASH_REGIME, AMBIENT_MIMIC,
         ZEBRA_AGONISTIC, STIPPLE_DRIFT }   from './regimes/index.js';
export { PIGMENTS, STRUCTURAL, LEUCOPHORE,
         DEIMATIC, SAND, REEF_NEON }        from './utils/palettes.js';
export { sobelEdgeMap, meanEdgeDensity,
         suggestRegime }                    from './utils/sobel.js';
