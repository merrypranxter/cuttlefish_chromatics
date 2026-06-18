#version 300 es
// ─────────────────────────────────────────────────────────────
// chromatophore.frag.glsl
// Layer 4 (top of optical stack): muscle-driven pigment pixels.
//
// Per-cell data (center, r0, pigment class, activation) lives in
// u_chromData — a data texture updated each frame from the control field.
// Each cell expands/contracts: r = r0 * (1.0 + 1.24 * activation)
// Three pigment classes composite subtractively over the substrate:
//   class 0 → yellow   #e8b84b
//   class 1 → red      #b5502a
//   class 2 → brown    #2a1a12
//
// u_chromData format (RGBA32F, one texel per cell):
//   R = cell.center.x  (0..1 UV space)
//   G = cell.center.y
//   B = encoded:  pigmentClass (0/1/2) packed in floor, r0 in fract * 0.5
//   A = activation (0..1, written each frame from the control field output)
// ─────────────────────────────────────────────────────────────
precision highp float;

uniform sampler2D u_substrateLayer;   // iridophore pass output
uniform sampler2D u_chromData;        // per-cell data texture
uniform sampler2D u_controlField;     // control field FBO (activation in .r)

uniform vec2  u_resolution;
uniform ivec2 u_gridSize;             // e.g. ivec2(64, 64) — total cells = gridSize.x * gridSize.y
uniform float u_deimaticEnvelope;     // 0..1  deimatic flash multiplier (applied to brown/dark cells)

in  vec2 v_uv;
out vec4 fragColor;

// Pigment colours (subtractive layering order: yellow → red → brown)
const vec3 PIGMENT_YELLOW = vec3(0.910, 0.722, 0.294); // #e8b84b
const vec3 PIGMENT_RED    = vec3(0.710, 0.314, 0.165); // #b5502a
const vec3 PIGMENT_BROWN  = vec3(0.165, 0.102, 0.071); // #2a1a12

// Deimatic warning palette override (startle flash)
const vec3 DEIMATIC_DARK  = vec3(0.039, 0.039, 0.039); // #0a0a0a
const vec3 DEIMATIC_LIGHT = vec3(0.949, 0.949, 0.949); // #f2f2f2
const vec3 DEIMATIC_RED   = vec3(0.769, 0.118, 0.227); // #c41e3a

// Soft-edge disk: returns 0..1 coverage
float diskCoverage(vec2 uv, vec2 center, float r) {
    float d = distance(uv, center);
    return smoothstep(r, r * 0.55, d);
}

// Decode r0 and pigment class from packed B channel
void decodeCell(float packed, out int pigmentClass, out float r0) {
    pigmentClass = int(floor(packed));          // 0, 1, or 2
    r0           = fract(packed) * 0.04 + 0.004; // maps 0..0.5 → r0 0.004..0.024 (UV space)
}

void main() {
    vec3 substrate = texture(u_substrateLayer, v_uv).rgb;

    // Accumulate per-pigment coverage by iterating all cells in the data texture.
    // Cells are stored row-major; we only test cells whose center is within a
    // reasonable radius of the current fragment for efficiency.
    float covY = 0.0;   // yellow
    float covR = 0.0;   // red
    float covB = 0.0;   // brown

    int totalCells = u_gridSize.x * u_gridSize.y;
    vec2 dataTexSize = vec2(float(u_gridSize.x), float(u_gridSize.y));

    // Neighbour search radius in UV space — must cover max expanded radius
    // r_max = r0_max * (1 + 1.24) = 0.024 * 2.24 ≈ 0.054  → search ±2 grid cells
    float searchRadius = 0.06;

    // Determine the grid cell range overlapping our fragment
    vec2  cellUV   = v_uv * dataTexSize;
    ivec2 cellMin  = ivec2(max(vec2(0.0), floor(cellUV - searchRadius * dataTexSize)));
    ivec2 cellMax  = ivec2(min(dataTexSize - 1.0, ceil(cellUV + searchRadius * dataTexSize)));

    for (int iy = cellMin.y; iy <= cellMax.y; iy++) {
        for (int ix = cellMin.x; ix <= cellMax.x; ix++) {
            vec2  texelUV = (vec2(float(ix), float(iy)) + 0.5) / dataTexSize;
            vec4  cellData = texture(u_chromData, texelUV);

            vec2  center = cellData.rg;
            float packed = cellData.b;
            float activation = cellData.a;

            int   pigClass;
            float r0;
            decodeCell(packed, pigClass, r0);

            // Chromatophore radius model: r = r0 * (1 + 1.24 * a)
            float r = r0 * (1.0 + 1.24 * activation);

            float cov = diskCoverage(v_uv, center, r);
            if (cov <= 0.0) continue;

            if      (pigClass == 0) covY = max(covY, cov);
            else if (pigClass == 1) covR = max(covR, cov);
            else                    covB = max(covB, cov);
        }
    }

    // Subtractive composite: yellow first (lightest), then red, then brown (darkest on top)
    vec3 col = substrate;
    col = mix(col, PIGMENT_YELLOW, covY * 0.85);
    col = mix(col, PIGMENT_RED,    covR * 0.90);
    col = mix(col, PIGMENT_BROWN,  covB * 0.95);

    // Deimatic flash overlay — blooms the warning colours
    if (u_deimaticEnvelope > 0.0) {
        float env  = u_deimaticEnvelope;
        // Shift palette toward max-contrast warning set
        vec3 flash = mix(DEIMATIC_DARK, DEIMATIC_LIGHT, step(0.5, covY + covR));
        flash      = mix(flash, DEIMATIC_RED, covR * env);
        col        = mix(col, flash, env * 0.75);
    }

    fragColor = vec4(col, 1.0);
}
