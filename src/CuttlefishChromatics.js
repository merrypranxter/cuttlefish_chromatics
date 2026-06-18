// ─────────────────────────────────────────────────────────────
// CuttlefishChromatics.js
// Main orchestrator: assembles the three-layer optical stack,
// manages the ping-pong control field FBO, and drives the
// chromatophore grid each frame.
//
// Render order (bottom → top):
//   1. Leucophore base      (leucophore.frag.glsl)
//   2. Iridophore under-glow (iridophore.frag.glsl)
//   3. Control field FBO    (ControlField.js — ping-pong)
//   4. Chromatophore layer  (chromatophore.frag.glsl)
//   5. Composite + post     (composite.frag.glsl)
// ─────────────────────────────────────────────────────────────

import * as THREE from 'three';

import { ChromatophoreGrid }              from './ChromatophoreGrid.js';
import { ControlField }                   from './ControlField.js';
import { REGIMES, DeimaticFlash, DEIMATIC_FLASH_REGIME } from './regimes/index.js';
import { meanEdgeDensity }                from './utils/sobel.js';

import leucophoreFrag     from '../shaders/leucophore.frag.glsl?raw';
import iridophoreFrag     from '../shaders/iridophore.frag.glsl?raw';
import chromatophoreFrag  from '../shaders/chromatophore.frag.glsl?raw';
import compositeFrag      from '../shaders/composite.frag.glsl?raw';
import fullscreenVert     from '../shaders/fullscreen.vert.glsl?raw';

export class CuttlefishChromatics {
  /**
   * @param {THREE.WebGLRenderer} renderer
   * @param {object} opts
   * @param {number}  opts.width          — render resolution (default canvas width)
   * @param {number}  opts.height
   * @param {number}  opts.gridW          — chromatophore grid columns (default 64)
   * @param {number}  opts.gridH          — chromatophore grid rows    (default 64)
   * @param {number}  opts.regime         — initial regime index 0..5  (default 5 = stipple)
   * @param {THREE.Texture} opts.background — ambient-mimic input texture (optional)
   */
  constructor(renderer, opts = {}) {
    this.renderer = renderer;

    const canvas = renderer.domElement;
    this.width   = opts.width  ?? canvas.width;
    this.height  = opts.height ?? canvas.height;
    this.gridW   = opts.gridW  ?? 64;
    this.gridH   = opts.gridH  ?? 64;

    this._time      = 0.0;
    this._regime    = opts.regime ?? 5;
    this._bgTexture = opts.background ?? null;

    // Deimatic flash envelope helper
    this.deimaticFlash = new DeimaticFlash();

    // ── Chromatophore grid ──────────────────────────────────
    this.grid = new ChromatophoreGrid(this.gridW, this.gridH, 0.4);

    // ── Control field (ping-pong FBO) ───────────────────────
    this.controlField = new ControlField(renderer, this.width, this.height);

    // ── Intermediate render targets ─────────────────────────
    const rtOpts = { type: THREE.UnsignedByteType, depthBuffer: false };
    this._leucoRT  = new THREE.WebGLRenderTarget(this.width, this.height, rtOpts);
    this._iriRT    = new THREE.WebGLRenderTarget(this.width, this.height, rtOpts);
    this._chromRT  = new THREE.WebGLRenderTarget(this.width, this.height, rtOpts);

    // ── Default grey background when none provided ──────────
    this._defaultBg = new THREE.DataTexture(
      new Uint8Array([128, 128, 128, 255]), 1, 1,
      THREE.RGBAFormat, THREE.UnsignedByteType
    );
    this._defaultBg.needsUpdate = true;

    // ── Build materials ─────────────────────────────────────
    this._buildMaterials();

    // ── Apply initial regime ────────────────────────────────
    this.setRegime(this._regime);
  }

  // ── Material construction ────────────────────────────────────────────────────
  _buildMaterials() {
    const bg = this._bgTexture ?? this._defaultBg;

    this._leucoMat = new THREE.RawShaderMaterial({
      vertexShader:   fullscreenVert,
      fragmentShader: leucophoreFrag,
      uniforms: {
        u_background:  { value: bg },
        u_resolution:  { value: new THREE.Vector2(this.width, this.height) },
        u_ambientMix:  { value: 0.25 },
        u_ambientColor:{ value: new THREE.Color(0xefe6d6) },
      },
      glslVersion: THREE.GLSL3,
    });

    this._iriMat = new THREE.RawShaderMaterial({
      vertexShader:   fullscreenVert,
      fragmentShader: iridophoreFrag,
      uniforms: {
        u_leucophoreLayer: { value: this._leucoRT.texture },
        u_resolution:      { value: new THREE.Vector2(this.width, this.height) },
        u_time:            { value: 0.0 },
        u_iridoStrength:   { value: 0.6 },
        u_plateletPhase:   { value: 0.0 },
        u_viewDir:         { value: new THREE.Vector3(0, 0, 1) },
      },
      glslVersion: THREE.GLSL3,
    });

    this._chromMat = new THREE.RawShaderMaterial({
      vertexShader:   fullscreenVert,
      fragmentShader: chromatophoreFrag,
      uniforms: {
        u_substrateLayer:    { value: this._iriRT.texture },
        u_chromData:         { value: this.grid.texture },
        u_controlField:      { value: this.controlField.texture },
        u_resolution:        { value: new THREE.Vector2(this.width, this.height) },
        u_gridSize:          { value: new THREE.Vector2(this.gridW, this.gridH) },
        u_deimaticEnvelope:  { value: 0.0 },
      },
      glslVersion: THREE.GLSL3,
    });

    this._compositeMat = new THREE.RawShaderMaterial({
      vertexShader:   fullscreenVert,
      fragmentShader: compositeFrag,
      uniforms: {
        u_chromLayer:    { value: this._chromRT.texture },
        u_controlField:  { value: this.controlField.texture },
        u_resolution:    { value: new THREE.Vector2(this.width, this.height) },
        u_time:          { value: 0.0 },
        u_grainStrength: { value: 0.04 },
        u_bloomStrength: { value: 0.15 },
        u_sssStrength:   { value: 0.30 },
      },
      glslVersion: THREE.GLSL3,
    });

    // Shared fullscreen scene + camera
    this._scene  = new THREE.Scene();
    this._camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._quad   = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null);
    this._scene.add(this._quad);
  }

  // ── Pass rendering helper ────────────────────────────────────────────────────
  _renderPass(material, target) {
    this._quad.material = material;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this._scene, this._camera);
  }

  // ── Public API ───────────────────────────────────────────────────────────────

  /**
   * Set the active display regime (0..5).
   * @param {number} index
   */
  setRegime(index) {
    const regime = REGIMES[index];
    if (!regime) return;
    this._regime = index;
    this.controlField.applyRegime(regime);

    // Deimatic flash is a special scripted regime
    if (index === 2) {
      this.deimaticFlash.trigger();
    }
  }

  /**
   * Provide (or replace) the ambient-mimic background texture.
   * @param {THREE.Texture} texture
   */
  setBackground(texture) {
    this._bgTexture = texture;
    this._leucoMat.uniforms.u_background.value = texture;
    this.controlField._material.uniforms.u_background.value = texture;
  }

  /**
   * Analyse the current background texture on the CPU and auto-tune
   * the disruptiveBias for the ambient-mimic regime.
   * Requires the background to be readable (e.g. a DataTexture or ImageTexture
   * with the source accessible via texture.image).
   */
  analyseBackground() {
    const tex = this._bgTexture;
    if (!tex || !tex.image) return;

    // Draw to an offscreen canvas to read pixel data
    const img = tex.image;
    const w = img.width || 256;
    const h = img.height || 256;
    const canvas = document.createElement('canvas');
    canvas.width  = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, w, h);
    const density = meanEdgeDensity(imageData.data, w, h);

    // Map edge density → disruptiveBias
    const bias = Math.min(1.0, density * 2.5);
    this.controlField._material.uniforms.u_disruptiveBias.value = bias;
  }

  /**
   * Trigger a deimatic flash (regime 2) regardless of current regime.
   */
  triggerDeimaticFlash() {
    this.deimaticFlash.trigger();
  }

  /**
   * Main render tick — call this every animation frame.
   * @param {number} dt  — delta time in seconds
   */
  tick(dt) {
    this._time += dt;
    const t = this._time;

    // 1. Step control field (ping-pong FBO)
    this.controlField.tick(t, dt, this._bgTexture);

    // 2. Update chromatophore activations from field (CPU fallback)
    //    For large grids, replace with a GPU-side update pass.
    this.grid.updateActivationsFromField(this.renderer, this.controlField.renderTarget);

    // Keep uniform references fresh (textures swap each frame)
    this._chromMat.uniforms.u_controlField.value = this.controlField.texture;
    this._chromMat.uniforms.u_chromData.value    = this.grid.texture;
    this._compositeMat.uniforms.u_controlField.value = this.controlField.texture;

    // 3. Deimatic envelope
    const deimEnv = this.deimaticFlash.evaluate();
    this._chromMat.uniforms.u_deimaticEnvelope.value = deimEnv;

    // 4. Leucophore pass → _leucoRT
    this._renderPass(this._leucoMat, this._leucoRT);

    // 5. Iridophore pass → _iriRT
    this._iriMat.uniforms.u_time.value         = t;
    this._iriMat.uniforms.u_plateletPhase.value = t;
    this._renderPass(this._iriMat, this._iriRT);

    // 6. Chromatophore pass → _chromRT
    this._renderPass(this._chromMat, this._chromRT);

    // 7. Composite + post → screen (null render target)
    this._compositeMat.uniforms.u_time.value = t;
    this._renderPass(this._compositeMat, null);

    // Restore default render target
    this.renderer.setRenderTarget(null);
  }

  dispose() {
    this.grid.dispose();
    this.controlField.dispose();
    this._leucoRT.dispose();
    this._iriRT.dispose();
    this._chromRT.dispose();
    this._leucoMat.dispose();
    this._iriMat.dispose();
    this._chromMat.dispose();
    this._compositeMat.dispose();
    this._defaultBg.dispose();
  }
}
