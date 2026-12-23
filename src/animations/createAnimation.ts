import type { AnimationCategory, AnimationDefinition, AnimationVisual } from "./types";

export const clampProgress = (value: number) => Math.max(0, Math.min(1, value));
export const easeProgress = (value: number) => {
  const progress = clampProgress(value);
  return progress * progress * (3 - 2 * progress);
};

export type EasingType = "linear" | "ease-in" | "ease-out" | "ease-in-out";

export function applyEasing(progress: number, easing: EasingType = "ease-in-out") {
  const value = clampProgress(progress);
  if (easing === "linear") return value;
  if (easing === "ease-in") return value * value;
  if (easing === "ease-out") return 1 - (1 - value) * (1 - value);
  return value * value * (3 - 2 * value);
}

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
