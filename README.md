# 🦑 Cuttlefish Chromatics

> *"A colorblind animal painting itself the exact color of a rock, in under a second, with its skin."*

A dynamic-skin module for [RepoScripter2](https://github.com/merrypranxter/reposcripter2). Cuttlefish skin is a **live, neurally-driven, three-layer display**: a grid of muscle-actuated pigment pixels firing in milliseconds over a slow substrate of structural color. This repo is the temporal engine — passing-cloud traveling waves, adaptive camouflage matching, and the millisecond chromatophore flicker. Where `structural_color` is the static physics of color-from-nanostructure, this is the **control system that animates it**.

---

## The pairing

```
snakeskin_systems   = a continuous field, FROZEN and quantized onto static scales
cuttlefish_chromatics = a continuous field, LIVE and broadcast over firing chromatophores
structural_color     = the static OPTICS of the substrate underneath both
```

Same deep mechanic — a discrete cell grid sampling a continuous field — but here the field is a **neural excitation wave** and the cells are **pigment pixels that physically grow and shrink**. The patterns don't sit still. That's the whole point: *the patterns that change.*

---

## The Three Layers

Real cephalopod skin is a stack. So is the shader.

| Layer | Mechanism | Speed | Renders as |
|-------|-----------|-------|-----------|
| **Chromatophores** (top) | elastic pigment sacs + radial muscle | **milliseconds** | yellow / red / brown pixels that expand on command |
| **Iridophores** (mid) | tunable Bragg stacks (reflectin) | seconds | blue / green / iridescent structural glow |
| **Leucophores** (bottom) | broadband scatterers | passive | white background that borrows the ambient light's color |

### Chromatophore = a muscle-driven pixel

Each chromatophore is a pigment sac ringed by radial muscles. Fire the muscles and the sac stretches — surface area expands **up to ~500%** in under a second, flooding that patch with color. Release and elastic recoil snaps it shut. Hundreds per square millimeter, each wired to a motor neuron with no real synaptic delay, so the skin switches like a screen refresh.

```
activation a ∈ [0,1]   →   sac radius  r = r0 · (1 + 1.24·a)     // √5 ≈ 2.24× radius = ~500% area
```

The maddening part, kept as flavor in the seed: cuttlefish are **effectively colorblind** (one visual pigment) yet match background *color* — the leading hypothesis is they exploit chromatic aberration through a weird w-shaped pupil. The skin out-sees the eye.

---

## GPU Architecture

```
Leucophore Base
  (broadband white — samples ambient / background tint)
         ↓
Iridophore Under-glow   ← references structural_color
  (slow structural blue/green, view-dependent)
         ↓
Control Field FBO  ◀── THE DYNAMIC HEART
  (excitable medium + passing-cloud waves + camo-match drive)
         ↓
Chromatophore Layer
  (per-cell pigment disks, radius = f(activation), yellow→red→brown stacked)
         ↓
Composite + Post
  (subsurface softness, faint bloom, grain)
```

The **control field** is where "patterns that change" lives. It runs an excitable-medium lattice (FitzHugh-Nagumo style) plus an advected wave term, ping-ponged on an FBO, and its value at each chromatophore center sets that pixel's activation every frame.

---

## The Display Regimes

Cuttlefish don't have infinite patterns — they have a finite set of chromatic *components* that combine into named *body patterns* (the Hanlon & Messenger framework). Encoded as regimes:

| # | Regime | What it does |
|---|--------|--------------|
| 0 | **passing cloud** | dark bands travel across the body in waves — the hypnotic prey-capture display |
| 1 | **disruptive armor** | bold high-contrast blocks (white square, mantle bars) that shatter the body outline |
| 2 | **deimatic flash** | startle: spread wide, dark eye-rings bloom, paired spots flash — "boo" |
| 3 | **ambient mimic** | adaptive camouflage — sample a background and drive activations to match it |
| 4 | **zebra agonistic** | intense male display: bold zebra striping + dark face, mating/fighting |
| 5 | **stipple drift** | slow fine shimmer, resting sand-match, the idle animation |
| 6 | **papillae texture** | (extension) 3D skin bumps — drives a displacement layer, not color |

---

## Adaptive Camouflage — "becomes the rock"

Feed `ambient mimic` a target texture (a photo, a background, another repo's output) and it drives the chromatophore field to match local **luminance, contrast, and edge density** — the three cues real cuttlefish actually use to pick a body pattern. High-contrast background → disruptive components fire. Fine uniform background → stipple. The skin solves for the scene.

```glsl
// drive chromatophore activation toward a sampled background
float target = luminance(texture(u_background, cellCenter).rgb);
float edges  = sobel(u_background, cellCenter);          // local contrast cue
float activation = mix(target, step(0.5, edges), u_disruptiveBias);
```

---

## Palettes

| Set | Hex |
|-----|-----|
| **pigment** (chromatophores) | `#e8b84b` yellow · `#b5502a` orange-red · `#2a1a12` sepia-black |
| **structural** (iridophores) | `#2e8bc0` blue · `#1fa37a` green · iridescent shift |
| **leucophore** | `#efe6d6` warm white |
| **deimatic warning** | `#0a0a0a` · `#f2f2f2` · `#c41e3a` (max contrast startle) |
| **ambient sand** | `#cdbb96` · `#9c8458` · `#5c4a30` |
| **reef neon** (maximalist override) | `#ff2e97` · `#00f0ff` · `#a8ff3e` · `#1a0030` |

---

## Files

| File | What it is |
|------|-----------|
| `repo_seed.txt` | Full deep-dive: three-layer model, chromatophore muscle math, control-field GLSL, six display regimes, camo-match rig |
| `README.md` | This codex |
| `context.manifest.json` | RepoScripter2 file manifest |

---

## Used By / Talks To

Context source for [RepoScripter2](https://github.com/merrypranxter/reposcripter2). Part of the [ShaderForge](https://github.com/merrypranxter/shaderforge3) ecosystem.

**Leans on:** [`structural_color`](https://github.com/merrypranxter/structural_color) · [`thin_film_iridescence`](https://github.com/merrypranxter/thin_film_iridescence) (iridophore layer) · [`reaction_diffusion`](https://github.com/merrypranxter/reaction_diffusion) · [`cellular_automata`](https://github.com/merrypranxter/cellular_automata) (excitable control field)
**Sister to:** [`snakeskin_systems`](https://github.com/merrypranxter/snakeskin_systems) (same cell-grid-samples-a-field mechanic; the static vs live pair)
**Engine generalizes to:** octopus & squid skin — same three layers, different parameters and body geometry.

---

<div align="center">
<sub>three layers. hundreds of pixels per mm². millisecond refresh. a screen made of muscle.</sub>
</div>
