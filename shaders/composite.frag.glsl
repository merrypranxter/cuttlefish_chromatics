#version 300 es
// ─────────────────────────────────────────────────────────────
// composite.frag.glsl
// Final composite + post-processing pass.
//
// Applies:
//   • Subsurface-scatter softness (blur chromatophore edges into substrate)
//   • Faint bloom on high-activation chromatophore regions
//   • Film grain (biological skin is never perfectly uniform)
//   • Gamma correction (output sRGB)
// ─────────────────────────────────────────────────────────────
precision highp float;

uniform sampler2D u_chromLayer;     // chromatophore composite
uniform sampler2D u_controlField;   // control field (activation in .r) for bloom mask
uniform vec2      u_resolution;
uniform float     u_time;
uniform float     u_grainStrength;  // 0..1, default 0.04
uniform float     u_bloomStrength;  // 0..1, default 0.15
uniform float     u_sssStrength;    // subsurface softness, default 0.3

in  vec2 v_uv;
out vec4 fragColor;

float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
}

// 9-tap box blur (cheap SSS approximation)
vec3 boxBlur(sampler2D tex, vec2 uv, vec2 px, float radius) {
    vec3 sum = vec3(0.0);
    float count = 0.0;
    for (float dy = -radius; dy <= radius; dy += 1.0) {
        for (float dx = -radius; dx <= radius; dx += 1.0) {
            sum   += texture(tex, uv + vec2(dx, dy) * px).rgb;
            count += 1.0;
        }
    }
    return sum / count;
}

// Tonemap (ACES filmic approximation)
vec3 aces(vec3 x) {
    float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x*(a*x+b))/(x*(c*x+d)+e), 0.0, 1.0);
}

void main() {
    vec2 px = 1.0 / u_resolution;

    // Base chromatophore composite
    vec3 chromCol  = texture(u_chromLayer, v_uv).rgb;

    // Subsurface softness: blend a blurred version of the chromatophore layer
    vec3 blurred   = boxBlur(u_chromLayer, v_uv, px, 2.0);
    vec3 col       = mix(chromCol, blurred, u_sssStrength * 0.4);

    // Bloom: sample activation from control field as bloom mask
    float activation = texture(u_controlField, v_uv).r;
    float bloomMask  = smoothstep(0.65, 1.0, activation);
    vec3  bloomCol   = boxBlur(u_chromLayer, v_uv, px, 3.0) * vec3(1.05, 0.95, 0.8);
    col = mix(col, col + bloomCol * 0.5, bloomMask * u_bloomStrength);

    // Film grain — biologically plausible skin texture noise
    float grain = (hash21(v_uv + fract(u_time * 0.317)) - 0.5) * u_grainStrength;
    col += grain;

    // Tonemap + gamma
    col = aces(col);
    col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));

    fragColor = vec4(col, 1.0);
}
