// ─────────────────────────────────────────────────────────────
// common.glsl  —  shared utilities for all cuttlefish_chromatics shaders
// ─────────────────────────────────────────────────────────────

// Luminance (Rec.709)
float luminance(vec3 c) {
    return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

// 3×3 Sobel edge-magnitude on a sampler2D
// Returns 0 (flat) .. 1 (hard edge)
float sobel(sampler2D tex, vec2 uv, vec2 texelSize) {
    float tl = luminance(texture(tex, uv + texelSize * vec2(-1.0,  1.0)).rgb);
    float tc = luminance(texture(tex, uv + texelSize * vec2( 0.0,  1.0)).rgb);
    float tr = luminance(texture(tex, uv + texelSize * vec2( 1.0,  1.0)).rgb);
    float ml = luminance(texture(tex, uv + texelSize * vec2(-1.0,  0.0)).rgb);
    float mr = luminance(texture(tex, uv + texelSize * vec2( 1.0,  0.0)).rgb);
    float bl = luminance(texture(tex, uv + texelSize * vec2(-1.0, -1.0)).rgb);
    float bc = luminance(texture(tex, uv + texelSize * vec2( 0.0, -1.0)).rgb);
    float br = luminance(texture(tex, uv + texelSize * vec2( 1.0, -1.0)).rgb);

    float gx = -tl - 2.0*ml - bl + tr + 2.0*mr + br;
    float gy = -tl - 2.0*tc - tr + bl + 2.0*bc + br;
    return clamp(sqrt(gx*gx + gy*gy), 0.0, 1.0);
}

// Soft-edge disk coverage (radially smooth)
float diskCoverage(vec2 uv, vec2 center, float r) {
    float d = distance(uv, center);
    return smoothstep(r, r * 0.6, d);
}

// Pseudo-random hash from 2D seed
float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
}

// 2-component hash
vec2 hash22(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)),
             dot(p, vec2(269.5, 183.3)));
    return fract(sin(p) * 43758.5453);
}

// Simple 2D value noise [0..1]
float vnoise(vec2 uv) {
    vec2 i = floor(uv);
    vec2 f = fract(uv);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Discrete Laplacian (5-tap cross) on RGBA32F FBO
// Returns the laplacian of the red channel
float laplacian5(sampler2D tex, vec2 uv, vec2 px) {
    float c  = texture(tex, uv).r;
    float n  = texture(tex, uv + vec2( 0.0,  px.y)).r;
    float s  = texture(tex, uv + vec2( 0.0, -px.y)).r;
    float e  = texture(tex, uv + vec2( px.x,  0.0)).r;
    float w  = texture(tex, uv + vec2(-px.x,  0.0)).r;
    return n + s + e + w - 4.0 * c;
}
