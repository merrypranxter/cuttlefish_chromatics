#version 300 es
// ─────────────────────────────────────────────────────────────
// leucophore.frag.glsl
// Layer 1 (bottom): broadband diffuse scatterers.
// Returns a warm white base tinted by the sampled ambient / background color.
// This is the "paper" that chromatophore ink prints on.
// ─────────────────────────────────────────────────────────────
precision highp float;

uniform sampler2D u_background;   // ambient / scene background — may be null (use white)
uniform vec2      u_resolution;
uniform float     u_ambientMix;   // 0 = pure warm-white, 1 = full background tint
uniform vec3      u_ambientColor; // override when no background texture (default #efe6d6)

in  vec2 v_uv;
out vec4 fragColor;

void main() {
    // Leucophore base color — warm white (#efe6d6)
    vec3 leucoWhite = vec3(0.937, 0.902, 0.839); // #efe6d6

    // Sample background tint (broadband scattering picks up ambient light color)
    vec3 bgSample = texture(u_background, v_uv).rgb;

    // Mix toward background tint — real leucophores borrow the surrounding light color
    vec3 base = mix(leucoWhite, bgSample * leucoWhite, u_ambientMix);

    fragColor = vec4(base, 1.0);
}
