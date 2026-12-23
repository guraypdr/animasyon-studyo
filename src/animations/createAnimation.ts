import type { AnimationCategory, AnimationDefinition, AnimationVisual } from "./types";

export const clampProgress = (value: number) => Math.max(0, Math.min(1, value));
export const easeProgress = (value: number) => {
  const progress = clampProgress(value);
  return progress * progress * (3 - 2 * progress);
};

export function createAnimation(
  id: string,
  name: string,
  category: AnimationCategory,
  description: string,
  evaluate: (progress: number) => AnimationVisual,
  preview = "↗",
  variant?: string,
): AnimationDefinition {
  return {
    id,
    name,
    category,
    variant,
    description,
    preview,
    supportedTypes: [category],
    duration: { min: 0.3, max: 12, default: 1.8 },
    settings: [],
    evaluate,
  };
}
