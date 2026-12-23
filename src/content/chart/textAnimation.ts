import type { ChartObject } from "../../schemas/project";

export type ChartTextAnimation = "none" | "fade" | "sequence" | "slide-left" | "slide-right" | "slide-up" | "slide-down" | "scale" | "draw";

export function clampProgress(value: number) {
  return Math.max(0, Math.min(1, value));
}

export function getTitleAnimationStyle(object: ChartObject, progress: number) {
  const p = object.titleAnimationId === "none" ? 1 : clampProgress(progress);
  if (object.titleAnimationId === "slide-left") return { opacity: p, transform: `translateX(${(1 - p) * -36}px)` };
  if (object.titleAnimationId === "slide-right") return { opacity: p, transform: `translateX(${(1 - p) * 36}px)` };
  if (object.titleAnimationId === "slide-up") return { opacity: p, transform: `translateY(${(1 - p) * -18}px)` };
  if (object.titleAnimationId === "slide-down") return { opacity: p, transform: `translateY(${(1 - p) * 18}px)` };
  if (object.titleAnimationId === "scale") return { opacity: p, transform: `scale(${0.82 + 0.18 * p})` };
  return { opacity: p, transform: "none" };
}

export function getAxisProgress(object: ChartObject, progress: number, index: number) {
  if (object.axisAnimationId === "none") return 1;
  if (object.axisAnimationId === "sequence") return clampProgress(progress * 5 - index);
  return clampProgress(progress);
}

export function getCaptionProgress(object: ChartObject, progress: number, index: number, count: number) {
  if (object.captionAnimationId === "none") return 1;
  if (object.captionAnimationId === "sequence") return clampProgress(progress * (count + 1) - index);
  return clampProgress(progress);
}
