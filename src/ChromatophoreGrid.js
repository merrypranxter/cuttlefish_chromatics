// ─────────────────────────────────────────────────────────────
// ChromatophoreGrid.js
// Manages the per-cell data texture and the jittered Voronoi grid
// of chromatophore positions.
//
// Data texture format (RGBA32F, one texel per cell):
//   R = center.x  (0..1 UV space)
//   G = center.y
//   B = floor = pigment class (0/1/2), fract * 0.5 = r0 normalised
//   A = activation (0..1, written each frame from the control field)
// ─────────────────────────────────────────────────────────────

import * as THREE from 'three';

// Pigment class distribution by body zone (roughly head / mantle / arms)
const PIGMENT_RATIOS = [0.4, 0.35, 0.25]; // yellow : red : brown

/**
 * @param {number} gridW  — cells per row
 * @param {number} gridH  — cells per column
 * @param {number} jitter — UV-space jitter magnitude (default 0.4 of cell size)
 */
export class ChromatophoreGrid {
  constructor(gridW = 64, gridH = 64, jitter = 0.4) {
    this.gridW   = gridW;
    this.gridH   = gridH;
    this.count   = gridW * gridH;
    this.jitter  = jitter;

    // Packed Float32Array: 4 channels per cell
    this._data   = new Float32Array(this.count * 4);
    this._initGrid();

    this.texture = new THREE.DataTexture(
      this._data,
      gridW,
      gridH,
      THREE.RGBAFormat,
      THREE.FloatType
    );
    this.texture.needsUpdate = true;
  }

  // ── Initialise cell positions, r0, and pigment classes ──────
  _initGrid() {
    const cw = 1.0 / this.gridW;
    const ch = 1.0 / this.gridH;

    for (let iy = 0; iy < this.gridH; iy++) {
      for (let ix = 0; ix < this.gridW; ix++) {
        const i = iy * this.gridW + ix;

        // Jittered Voronoi cell centre
        const cx = (ix + 0.5 + (Math.random() - 0.5) * this.jitter) * cw;
        const cy = (iy + 0.5 + (Math.random() - 0.5) * this.jitter) * ch;

        // Pigment class — weighted random
        const r   = Math.random();
        let pigClass;
        if (r < PIGMENT_RATIOS[0])                          pigClass = 0; // yellow
        else if (r < PIGMENT_RATIOS[0] + PIGMENT_RATIOS[1]) pigClass = 1; // red
        else                                                 pigClass = 2; // brown

        // r0 with slight spatial variation (0.005..0.012 UV space)
        const r0 = 0.005 + Math.random() * 0.007;

        // Pack pigment class and r0 into B channel:
        // B = pigClass + (r0 normalised to [0,0.5])
        // r0 range 0.004..0.024, so (r0 - 0.004) / 0.04 maps to [0,0.5]
        const packedB = pigClass + (r0 - 0.004) / 0.04;

        const off = i * 4;
        this._data[off    ] = cx;
        this._data[off + 1] = cy;
        this._data[off + 2] = packedB;
        this._data[off + 3] = 0.0; // activation starts at 0
      }
    }
  }

  /**
   * Update activations from the control-field render target.
   * Reads the R channel (activation) of the FBO back to CPU and
   * distributes it to the nearest chromatophore cell.
   *
   * NOTE: For high cell counts prefer a GPU-side update pass
   * (see ControlField.updateChromData()). This CPU path is
   * provided as a simple fallback and for small grids.
   *
   * @param {THREE.WebGLRenderer} renderer
   * @param {THREE.WebGLRenderTarget} controlFieldRT
   */
  updateActivationsFromField(renderer, controlFieldRT) {
    const w = this.gridW;
    const h = this.gridH;
    const buf = new Float32Array(w * h * 4);
    renderer.readRenderTargetPixels(controlFieldRT, 0, 0, w, h, buf);

    for (let i = 0; i < this.count; i++) {
      const off = i * 4;
      // Sample control field at the cell centre using nearest-neighbour lookup
      const cx = this._data[off    ];
      const cy = this._data[off + 1];
      const px = Math.min(Math.floor(cx * w), w - 1);
      const py = Math.min(Math.floor(cy * h), h - 1);
      const fieldOff = (py * w + px) * 4;
      this._data[off + 3] = buf[fieldOff]; // R = activation
    }

    this.texture.needsUpdate = true;
  }

  /**
   * Override activations directly (useful for regime presets / scripted beats).
   * @param {Float32Array} activations  — length == this.count
   */
  setActivations(activations) {
    for (let i = 0; i < this.count; i++) {
      this._data[i * 4 + 3] = Math.max(0, Math.min(1, activations[i]));
    }
    this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture.dispose();
  }
}
