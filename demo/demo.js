// demo.js — wires up Three.js renderer + CuttlefishChromatics live demo
import * as THREE from 'three';
import { CuttlefishChromatics } from '../src/CuttlefishChromatics.js';

// ── Renderer ──────────────────────────────────────────────────
const canvas   = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(1);

const SIZE = Math.min(window.innerWidth, window.innerHeight, 800);
renderer.setSize(SIZE, SIZE);

// ── Cuttlefish engine ─────────────────────────────────────────
const skin = new CuttlefishChromatics(renderer, {
  width:   SIZE,
  height:  SIZE,
  gridW:   64,
  gridH:   64,
  regime:  5,   // start on stipple drift
});

// ── Regime buttons ────────────────────────────────────────────
document.querySelectorAll('.regime-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const idx = parseInt(btn.dataset.regime, 10);
    skin.setRegime(idx);
    document.querySelectorAll('.regime-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// ── Deimatic flash ────────────────────────────────────────────
document.getElementById('deimatic-btn').addEventListener('click', () => {
  skin.triggerDeimaticFlash();
});

// ── Background loader (ambient mimic) ─────────────────────────
document.getElementById('bg-label').addEventListener('click', () => {
  document.getElementById('bg-input').click();
});

document.getElementById('bg-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const url = URL.createObjectURL(file);
  const loader = new THREE.TextureLoader();
  loader.load(url, (tex) => {
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearFilter;
    skin.setBackground(tex);
    skin.analyseBackground();
    // Auto-switch to ambient mimic regime
    skin.setRegime(3);
    document.querySelectorAll('.regime-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.regime === '3');
    });
  });
});

// ── Render loop ────────────────────────────────────────────────
let lastTime = performance.now();
let frameCount = 0;
let fpsTimer = 0;

function animate() {
  requestAnimationFrame(animate);

  const now = performance.now();
  const dt  = Math.min((now - lastTime) / 1000, 0.05); // cap at 50ms
  lastTime  = now;

  skin.tick(dt);

  // FPS counter
  frameCount++;
  fpsTimer += dt;
  if (fpsTimer >= 0.5) {
    const fps = Math.round(frameCount / fpsTimer);
    document.getElementById('fps').textContent = `${fps} fps`;
    frameCount = 0;
    fpsTimer   = 0;
  }
}

animate();

// ── Resize handler ─────────────────────────────────────────────
window.addEventListener('resize', () => {
  const s = Math.min(window.innerWidth, window.innerHeight, 800);
  renderer.setSize(s, s);
  // Note: full dynamic resize would require rebuilding render targets;
  // for the demo we keep a fixed size and scale via CSS.
});
