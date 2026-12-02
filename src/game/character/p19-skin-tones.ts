// Linear RGB multipliers for the imported TEXTURA base-color map.
export const P19_SKIN_TONES = [
  { id: "reese-fair", label: "Reese · Fair", tint: [3.15, 3.25, 3.10] },
  { id: "reese", label: "Reese · Light", tint: [2.05, 2.00, 1.85] },
  { id: "light-medium", label: "Light medium", tint: [1.60, 1.44, 1.26] },
  { id: "medium", label: "Medium", tint: [1.24, 1.10, 0.94] },
  { id: "source", label: "Source · Medium deep", tint: [1, 1, 1] },
  { id: "deep", label: "Deep", tint: [0.70, 0.63, 0.57] },
] as const;

export const DEFAULT_P19_SKIN_TONE = P19_SKIN_TONES[0];
export type P19SkinTone = (typeof P19_SKIN_TONES)[number];
