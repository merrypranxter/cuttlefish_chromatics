// ─────────────────────────────────────────────────────────────
// ControlField.js
// Manages the ping-pong FBO pair for the excitable control field.
// Runs live every frame — never settles and freezes.
// ─────────────────────────────────────────────────────────────

import * as THREE from 'three';

import controlFieldFrag from '../shaders/control_field.frag.glsl?raw';
import fullscreenVert   from '../shaders/fullscreen.vert.glsl?raw';

const DEFAULT_PARAMS = {
  // FitzHugh-Nagumo
  fnD:       0.8,
  fnEpsilon: 0.08,
  fnBeta:    0.7,
  fnGamma:   0.8,
  fnI:       0.05,
  // Passing cloud
  cloudDir:   new THREE.Vector2(1.0, 0.1),
  cloudSpeed: 1.5,
  cloudFreq:  3.0,
  cloudCount: 2.0,
  // Camo
  disruptiveBias: 0.2,
};

export class ControlField {
  /**
   * @param {THREE.WebGLRenderer} renderer
   * @param {number} width   — FBO resolution (should match canvas or desired precision)
   * @param {number} height
   * @param {object} params  — override default FN / cloud / camo params
   */
  constructor(renderer, width, height, params = {}) {
    this.renderer = renderer;
    this.width    = width;
    this.height   = height;
    this.params   = Object.assign({}, DEFAULT_PARAMS, params);

    // Seed the initial field with random noise so waves start immediately
    const noiseData = new Float32Array(width * height * 4);
    for (let i = 0; i < noiseData.length; i += 4) {
      noiseData[i    ] = (Math.random() - 0.5) * 1.5; // u ∈ [-0.75, 0.75]
      noiseData[i + 1] = (Math.random() - 0.5) * 0.5; // v
      noiseData[i + 2] = 0.0;
      noiseData[i + 3] = 1.0;
    }

    const seedTex = new THREE.DataTexture(
      noiseData, width, height,
      THREE.RGBAFormat, THREE.FloatType
    );
    seedTex.needsUpdate = true;

    const rtOpts = {
      type:   THREE.FloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    };

    // Ping-pong targets
    this._rts = [
      new THREE.WebGLRenderTarget(width, height, rtOpts),
      new THREE.WebGLRenderTarget(width, height, rtOpts),
    ];
    this._read  = 0; // index into _rts for the "previous" field
    this._write = 1; // index for the "current" write target

    // Default background (neutral grey)
    this._defaultBg = new THREE.DataTexture(
      new Uint8Array([128, 128, 128, 255]), 1, 1,
      THREE.RGBAFormat, THREE.UnsignedByteType
    );
    this._defaultBg.needsUpdate = true;

    this._material = new THREE.RawShaderMaterial({
      vertexShader:   fullscreenVert,
      fragmentShader: controlFieldFrag,
      uniforms: {
        u_prevField:       { value: seedTex },
        u_background:      { value: this._defaultBg },
        u_resolution:      { value: new THREE.Vector2(width, height) },
        u_time:            { value: 0.0 },
        u_dt:              { value: 1.0 / 60.0 },
        u_wA:              { value: 0.6 },
        u_wB:              { value: 0.3 },
        u_wC:              { value: 0.1 },
        u_fnD:             { value: this.params.fnD },
        u_fnEpsilon:       { value: this.params.fnEpsilon },
        u_fnBeta:          { value: this.params.fnBeta },
        u_fnGamma:         { value: this.params.fnGamma },
        u_fnI:             { value: this.params.fnI },
        u_cloudDir:        { value: this.params.cloudDir },
        u_cloudSpeed:      { value: this.params.cloudSpeed },
        u_cloudFreq:       { value: this.params.cloudFreq },
        u_cloudCount:      { value: this.params.cloudCount },
        u_disruptiveBias:  { value: this.params.disruptiveBias },
        u_bgTexelSize:     { value: new THREE.Vector2(1.0 / 512, 1.0 / 512) },
      },
      glslVersion: THREE.GLSL3,
    });

    this._scene  = new THREE.Scene();
    this._camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._quad   = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this._material);
    this._scene.add(this._quad);
  }

  /** Current readable render target (the result of the last tick). */
  get renderTarget() {
    return this._rts[this._read];
  }

  /** Current readable texture. */
  get texture() {
    return this._rts[this._read].texture;
  }

  /**
   * Step the control field forward by one frame.
   * @param {number} time   — elapsed time in seconds
   * @param {number} dt     — frame delta in seconds
   * @param {THREE.Texture} bgTex — optional background sampler (ambient mimic)
   */
  tick(time, dt, bgTex = null) {
    const u = this._material.uniforms;
    u.u_prevField.value = this._rts[this._read].texture;
    u.u_background.value = bgTex ?? this._defaultBg;
    u.u_time.value = time;
    u.u_dt.value   = dt;

    this.renderer.setRenderTarget(this._rts[this._write]);
    this.renderer.render(this._scene, this._camera);
    this.renderer.setRenderTarget(null);

    // Swap ping-pong
    const tmp    = this._read;
    this._read   = this._write;
    this._write  = tmp;
  }

  /**
   * Apply a regime preset's driver weights.
   * @param {{ wA, wB, wC, cloudSpeed, cloudFreq, cloudCount, cloudDir, disruptiveBias }} preset
   */
  applyRegime(preset) {
    const u = this._material.uniforms;
    if (preset.wA            !== undefined) u.u_wA.value           = preset.wA;
    if (preset.wB            !== undefined) u.u_wB.value           = preset.wB;
    if (preset.wC            !== undefined) u.u_wC.value           = preset.wC;
    if (preset.cloudSpeed    !== undefined) u.u_cloudSpeed.value   = preset.cloudSpeed;
    if (preset.cloudFreq     !== undefined) u.u_cloudFreq.value    = preset.cloudFreq;
    if (preset.cloudCount    !== undefined) u.u_cloudCount.value   = preset.cloudCount;
    if (preset.cloudDir      !== undefined) u.u_cloudDir.value.copy(preset.cloudDir);
    if (preset.disruptiveBias !== undefined) u.u_disruptiveBias.value = preset.disruptiveBias;
    if (preset.fnI            !== undefined) u.u_fnI.value           = preset.fnI;
    if (preset.fnEpsilon      !== undefined) u.u_fnEpsilon.value     = preset.fnEpsilon;
  }

  dispose() {
    this._rts[0].dispose();
    this._rts[1].dispose();
    this._material.dispose();
    this._defaultBg.dispose();
  }
}
