#version 300 es
// ─────────────────────────────────────────────────────────────
// iridophore.frag.glsl
// Layer 2 (middle): structural color under-glow.
// Tunable Bragg / thin-film interference from reflectin platelet stacks.
// View-dependent; slow hue-drift over seconds.
//
// NOTE: Full thin-film derivation lives in structural_color /
//       thin_film_iridescence. This shader approximates the result
//       and is intended to be replaced by an import from those repos.
// ─────────────────────────────────────────────────────────────
precision highp float;

uniform sampler2D u_leucophoreLayer;  // output of leucophore pass
uniform vec2      u_resolution;
uniform float     u_time;
uniform float     u_iridoStrength;    // 0..1  overall iridophore intensity
uniform float     u_plateletPhase;    // slow drift: u_time * 0.12 typically
uniform vec3      u_viewDir;          // normalised camera-to-fragment (passed from JS)

in  vec2 v_uv;
out vec4 fragColor;

// ── Approximated Bragg reflector peak wavelength ──────────────
// d  = effective platelet spacing (nm, mapped 100..350)
// n  = average refractive index of reflectin stack (~1.44)
// theta = angle of incidence
// lambda_peak = 2 * n * d * cos(theta)
// We map lambda_peak → RGB via a simple spectral curve.
float spectralWeight(float lambda, float peak) {
    // Gaussian spectral sensitivity centred on peak (nm)
    float sigma = 28.0;
    return exp(-0.5 * pow((lambda - peak) / sigma, 2.0));
}

vec3 braggColor(float d_nm, float cosTheta) {
    float n       = 1.44;
    float lambda  = 2.0 * n * d_nm * cosTheta;   // peak wavelength in nm

    // Approximate RGB from the spectral peak
    // R ~650, G ~540, B ~450 nm
    float r = spectralWeight(650.0, lambda);
    float g = spectralWeight(540.0, lambda);
    float b = spectralWeight(450.0, lambda);

    // Normalise so the brightest channel is 1
    float maxC = max(r, max(g, b)) + 0.001;
    return vec3(r, g, b) / maxC;
}

// Structural-color iridescence (blue/green dominant, Bragg peak ~460..510 nm)
vec3 iridophoreGlow(vec2 uv, float time) {
    // Slow hue oscillation as reflectin spacing drifts (seconds timescale)
    float drift = sin(time * 0.08 + uv.x * 1.4) * 0.5 + 0.5; // 0..1
    float d_nm  = mix(190.0, 240.0, drift);                    // spacing 190–240 nm → blue/green

    // Angle from a pseudo view vector (animate subtly for the view-dependent shimmer)
    float cosTheta = mix(0.75, 1.0, 0.5 + 0.5 * sin(time * 0.2 + uv.y * 3.0));

    return braggColor(d_nm, cosTheta);
}

void main() {
    vec3 leucoBase = texture(u_leucophoreLayer, v_uv).rgb;

    // Spatial noise to break uniformity (platelet density variation)
    vec2 noiseUV = v_uv * 8.0 + vec2(u_plateletPhase * 0.3, u_plateletPhase * 0.17);
    float spatialMod = 0.5 + 0.5 * sin(noiseUV.x * 2.3) * sin(noiseUV.y * 1.7);

    vec3 iriColor = iridophoreGlow(v_uv, u_time);

    // Add iridophore glow as a soft additive under-glow over the leucophore base
    float strength = u_iridoStrength * spatialMod;
    vec3  result   = leucoBase + iriColor * strength * 0.35;

    fragColor = vec4(result, 1.0);
}
