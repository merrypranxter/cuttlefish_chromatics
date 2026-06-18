#version 300 es
// ─────────────────────────────────────────────────────────────
// control_field.frag.glsl
// THE DYNAMIC HEART — runs live, ping-ponged every frame.
//
// Three drivers, each weighted by a uniform:
//   Driver A — FitzHugh-Nagumo excitable medium (mottle, flicker, spontaneous waves)
//   Driver B — Passing-cloud advected band generator (traveling dark stripes)
//   Driver C — Adaptive camo match (drives toward luminance/edge of u_background)
//
// Output: RGBA32F
//   R = activator u   (maps directly to chromatophore activation)
//   G = recovery  v   (FN recovery variable)
//   B = raw camo target (for blending)
//   A = passing-cloud contribution
// ─────────────────────────────────────────────────────────────
precision highp float;

// Previous frame state (ping-pong FBO)
uniform sampler2D u_prevField;
uniform sampler2D u_background;   // ambient-mimic target (may be noise when unused)

uniform vec2  u_resolution;
uniform float u_time;
uniform float u_dt;               // timestep (~0.016 = 60 fps)

// Driver weights
uniform float u_wA;               // excitable medium weight   (0..1)
uniform float u_wB;               // passing-cloud weight      (0..1)
uniform float u_wC;               // camo-match weight         (0..1)

// Driver A — FitzHugh-Nagumo parameters
uniform float u_fnD;              // diffusion  (~0.8)
uniform float u_fnEpsilon;        // recovery rate (~0.08)
uniform float u_fnBeta;           // offset     (~0.7)
uniform float u_fnGamma;          // recovery scale (~0.8)
uniform float u_fnI;              // external drive (~0.05)

// Driver B — Passing-cloud parameters
uniform vec2  u_cloudDir;         // travel direction (normalised)
uniform float u_cloudSpeed;       // ~1.5
uniform float u_cloudFreq;        // ~3.0
uniform float u_cloudCount;       // number of overlapping waves (1..4)

// Driver C — Camo-match parameters
uniform float u_disruptiveBias;   // 0 = smooth match, 1 = hard edge snap
uniform vec2  u_bgTexelSize;      // 1.0 / background resolution

in  vec2 v_uv;
out vec4 fragColor;

// ── Shared utils (inlined to avoid #include in WebGL) ──────────
float luminance(vec3 c) {
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

float sobel(sampler2D tex, vec2 uv, vec2 ts) {
    float tl = luminance(texture(tex, uv + ts * vec2(-1.0,  1.0)).rgb);
    float tc = luminance(texture(tex, uv + ts * vec2( 0.0,  1.0)).rgb);
    float tr = luminance(texture(tex, uv + ts * vec2( 1.0,  1.0)).rgb);
    float ml = luminance(texture(tex, uv + ts * vec2(-1.0,  0.0)).rgb);
    float mr = luminance(texture(tex, uv + ts * vec2( 1.0,  0.0)).rgb);
    float bl = luminance(texture(tex, uv + ts * vec2(-1.0, -1.0)).rgb);
    float bc = luminance(texture(tex, uv + ts * vec2( 0.0, -1.0)).rgb);
    float br = luminance(texture(tex, uv + ts * vec2( 1.0, -1.0)).rgb);
    float gx = -tl - 2.0*ml - bl + tr + 2.0*mr + br;
    float gy = -tl - 2.0*tc - tr + bl + 2.0*bc + br;
    return clamp(sqrt(gx*gx + gy*gy), 0.0, 1.0);
}

float laplacian5R(sampler2D tex, vec2 uv, vec2 px) {
    float c = texture(tex, uv).r;
    float n = texture(tex, uv + vec2( 0.0,  px.y)).r;
    float s = texture(tex, uv + vec2( 0.0, -px.y)).r;
    float e = texture(tex, uv + vec2( px.x,  0.0)).r;
    float w = texture(tex, uv + vec2(-px.x,  0.0)).r;
    return n + s + e + w - 4.0 * c;
}

// ── Driver A: FitzHugh-Nagumo excitable medium ──────────────
vec2 fitzhughNagumo(float u, float v, float lap_u) {
    float du = u - (u*u*u) / 3.0 - v + u_fnD * lap_u + u_fnI;
    float dv = u_fnEpsilon * (u + u_fnBeta - u_fnGamma * v);
    return vec2(du, dv);
}

// ── Driver B: Passing-cloud traveling bands ──────────────────
float passingCloud(vec2 uv, float t) {
    vec2  dir   = normalize(u_cloudDir);
    float total = 0.0;
    for (float k = 0.0; k < 4.0; k++) {
        if (k >= u_cloudCount) break;
        // Each cloud is slightly offset in frequency and direction to avoid rigid stripes
        float freqMod  = u_cloudFreq * (1.0 + k * 0.17);
        float speedMod = u_cloudSpeed * (1.0 + k * 0.09);
        vec2  dirMod   = normalize(dir + vec2(sin(k * 1.3) * 0.15, cos(k * 0.9) * 0.15));
        float phase    = dot(uv, dirMod) * freqMod - t * speedMod;
        float band     = smoothstep(0.35, 0.55, abs(fract(phase) - 0.5));
        total         += band / u_cloudCount;
    }
    return 1.0 - total; // dark band = high activation
}

// ── Driver C: Adaptive camo match ────────────────────────────
float camoMatch(vec2 uv) {
    float lum    = luminance(texture(u_background, uv).rgb);
    float edges  = sobel(u_background, uv, u_bgTexelSize);
    float aMatch = 1.0 - lum;                                // dark bg → expand dark pigment
    return mix(aMatch, step(0.5, edges), u_disruptiveBias);
}

void main() {
    vec2  px   = 1.0 / u_resolution;
    vec4  prev = texture(u_prevField, v_uv);
    float u    = prev.r;
    float v    = prev.g;

    // ─ Driver A ─────────────────────────────────────────────
    float lapU = laplacian5R(u_prevField, v_uv, px);
    vec2  fnDelta = fitzhughNagumo(u, v, lapU) * u_dt;
    float u_new = u + fnDelta.x;
    float v_new = v + fnDelta.y;

    // ─ Driver B ─────────────────────────────────────────────
    float cloud = passingCloud(v_uv, u_time);

    // ─ Driver C ─────────────────────────────────────────────
    float camo  = camoMatch(v_uv);

    // ─ Blend activation from all drivers ────────────────────
    // Map FN activator u (-2..2) → [0,1]
    float aNorm  = clamp((u_new + 2.0) * 0.25, 0.0, 1.0);
    float activation = u_wA * aNorm + u_wB * cloud + u_wC * camo;
    activation = clamp(activation / max(u_wA + u_wB + u_wC, 0.001), 0.0, 1.0);

    // Pack output: R=activation (for chromatophore layer), G=FN v, B=camo, A=cloud
    fragColor = vec4(activation, clamp(v_new, -3.0, 3.0), camo, cloud);
}
