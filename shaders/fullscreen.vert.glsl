#version 300 es
// ─────────────────────────────────────────────────────────────
// fullscreen.vert.glsl
// Minimal fullscreen-triangle vertex shader shared by all passes.
// Draws a clip-space triangle that covers the entire viewport —
// no vertex buffer needed (just gl.drawArrays(TRIANGLES, 0, 3)).
// ─────────────────────────────────────────────────────────────
precision highp float;

out vec2 v_uv;

void main() {
    // Generate a fullscreen triangle from gl_VertexID
    // ID 0: (-1, -1)   ID 1: ( 3, -1)   ID 2: (-1,  3)
    float x = float((gl_VertexID & 1) << 2) - 1.0;
    float y = float((gl_VertexID & 2) << 1) - 1.0;
    gl_Position = vec4(x, y, 0.0, 1.0);
    v_uv = (vec2(x, y) + 1.0) * 0.5;
}
