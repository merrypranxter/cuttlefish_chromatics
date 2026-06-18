// sobel.js — CPU-side edge-detection utilities
// Used when the background texture needs to be analysed on the CPU
// (e.g. for initial camo-regime selection before the GPU pass runs).

/**
 * Compute a per-pixel Sobel edge magnitude map from an ImageData or
 * flat Uint8ClampedArray (RGBA, row-major).
 *
 * @param {Uint8ClampedArray} data  — RGBA pixel data
 * @param {number} width
 * @param {number} height
 * @returns {Float32Array}  — edge magnitude [0..1] per pixel
 */
export function sobelEdgeMap(data, width, height) {
  const out = new Float32Array(width * height);

  const lum = (i) => {
    const off = i * 4;
    return 0.2126 * data[off] / 255 +
           0.7152 * data[off + 1] / 255 +
           0.0722 * data[off + 2] / 255;
  };

  const idx = (x, y) =>
    Math.min(Math.max(y, 0), height - 1) * width +
    Math.min(Math.max(x, 0), width - 1);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tl = lum(idx(x - 1, y - 1));
      const tc = lum(idx(x,     y - 1));
      const tr = lum(idx(x + 1, y - 1));
      const ml = lum(idx(x - 1, y    ));
      const mr = lum(idx(x + 1, y    ));
      const bl = lum(idx(x - 1, y + 1));
      const bc = lum(idx(x,     y + 1));
      const br = lum(idx(x + 1, y + 1));
      const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      out[y * width + x] = Math.min(Math.sqrt(gx * gx + gy * gy), 1.0);
    }
  }
  return out;
}

/**
 * Compute the mean edge density [0..1] of a background image.
 * High values suggest disruptive components should dominate;
 * low values → stipple / smooth camo.
 *
 * @param {Uint8ClampedArray} data
 * @param {number} width
 * @param {number} height
 * @returns {number}
 */
export function meanEdgeDensity(data, width, height) {
  const edgeMap = sobelEdgeMap(data, width, height);
  let sum = 0;
  for (let i = 0; i < edgeMap.length; i++) sum += edgeMap[i];
  return sum / edgeMap.length;
}

/**
 * Estimate a suitable display regime from background statistics.
 *
 * @param {Uint8ClampedArray} data
 * @param {number} width
 * @param {number} height
 * @returns {number}  — regime index 0..5
 */
export function suggestRegime(data, width, height) {
  const density = meanEdgeDensity(data, width, height);
  if (density > 0.35) return 1;  // disruptive armor
  if (density > 0.15) return 3;  // ambient mimic
  return 5;                       // stipple drift
}
