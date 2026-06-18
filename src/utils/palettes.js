// palettes.js — colour constants for all cuttlefish chromatics display regimes
// Hex strings and normalised vec3 values for use in JS and as uniform uploads.

export const PIGMENTS = {
  yellow: { hex: '#e8b84b', rgb: [0.910, 0.722, 0.294] },
  red:    { hex: '#b5502a', rgb: [0.710, 0.314, 0.165] },
  brown:  { hex: '#2a1a12', rgb: [0.165, 0.102, 0.071] },
};

export const STRUCTURAL = {
  blue:  { hex: '#2e8bc0', rgb: [0.180, 0.545, 0.753] },
  green: { hex: '#1fa37a', rgb: [0.122, 0.639, 0.478] },
};

export const LEUCOPHORE = {
  warmWhite: { hex: '#efe6d6', rgb: [0.937, 0.902, 0.839] },
};

export const DEIMATIC = {
  dark:  { hex: '#0a0a0a', rgb: [0.039, 0.039, 0.039] },
  light: { hex: '#f2f2f2', rgb: [0.949, 0.949, 0.949] },
  red:   { hex: '#c41e3a', rgb: [0.769, 0.118, 0.227] },
};

export const SAND = {
  light:  { hex: '#cdbb96', rgb: [0.804, 0.733, 0.588] },
  mid:    { hex: '#9c8458', rgb: [0.612, 0.518, 0.345] },
  dark:   { hex: '#5c4a30', rgb: [0.361, 0.290, 0.188] },
};

export const REEF_NEON = {
  pink:    { hex: '#ff2e97', rgb: [1.000, 0.180, 0.592] },
  cyan:    { hex: '#00f0ff', rgb: [0.000, 0.941, 1.000] },
  chartreuse: { hex: '#a8ff3e', rgb: [0.659, 1.000, 0.243] },
  void:    { hex: '#1a0030', rgb: [0.102, 0.000, 0.188] },
};
