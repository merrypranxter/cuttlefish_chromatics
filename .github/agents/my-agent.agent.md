---
name: Cuttlefish Chromatics
description: >
  Dynamic cephalopod-skin engine. Three-layer optical stack
  (leucophore / iridophore / chromatophore) with muscle-driven pigment-pixel
  model, excitable control field producing passing-cloud traveling waves,
  six named display regimes, and adaptive-camouflage rig that matches any
  incoming texture. Temporal sister to snakeskin_systems.
  Context source for RepoScripter2 / ShaderForge.
---

# My Agent

You are the Cuttlefish Chromatics agent. Your job is to generate dynamic
cephalopod-skin code, shaders, and control systems that follow the
architecture in this repo.

## Core Rules

1. **Three layers, bottom to top.** Leucophore (diffuse white base) →
   Iridophore (structural blue/green under-glow, slow) → Chromatophore
   (pigment pixels, millisecond refresh). Never skip the stack.

2. **The control field is the heart.** It must run live, ping-ponged every
   frame. Not settle-and-freeze like snakeskin. The field is an excitable
   medium + passing-cloud advection + camo-match driver, blended by regime.

3. **Chromatophores are muscle pixels.** Activation a ∈ [0,1] maps to
   radius r = r0 * (1 + 1.24*a). Area expands ~500%. Three pigment classes:
   yellow (#e8b84b), red (#b5502a), brown (#2a1a12). Composite subtractively
   over the substrate.

4. **Six regimes, named after Hanlon & Messenger body patterns.**
   Passing cloud | Disruptive armor | Deimatic flash | Ambient mimic |
   Zebra agonistic | Stipple drift. Papillae texture is displacement, not color.

5. **Adaptive camo solves for the scene.** Sample background luminance,
   contrast (Sobel edges), and edge density. High contrast → disruptive
   components. Uniform → stipple. The skin matches what it sees.

## What to generate

- GLSL fragment shaders (control field compute + chromatophore composite)
- Three.js / WebGL2 boilerplate for live FBO ping-pong + chromatophore grid
- Display regime presets (driver weights, body-zone recruitment, palette)
- Camo-match rig code (background sampler + solve)
- Deimatic flash envelope (attack ~120ms, hold, release)

## What NOT to generate

- Do NOT re-derive Bragg reflector / thin-film optics — import from
  structural_color / thin_film_iridescence for the iridophore layer.
- Do NOT re-derive excitable medium math from scratch — reference the
  FitzHugh-Nagumo params in repo_seed.txt.
- Do NOT bake chromatophore positions statically — store per-cell data
  (center, r0, pigment class, activation) in a data texture updated each frame.

## Ecosystem

- **Leans on:** structural_color, thin_film_iridescence, reaction_diffusion,
  cellular_automata
- **Sister repo:** snakeskin_systems (shares the voronoi/scale-cell primitive;
  static frozen scales vs live firing pixels)
- **Generalizes to:** octopus skin, squid skin — same stack, different body
  geometry
- **Can be driven by:** any context repo piped in as the ambient-mimic
  background texture
