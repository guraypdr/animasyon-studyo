import type { CSSProperties } from "react";
import type { SceneTransitionType } from "../schemas/project";

export const sceneTransitionLabels: Record<SceneTransitionType, string> = {
  none: "Geçiş yok (ani kesme)",
  fade: "Yumuşak belirme (fade)",
  "slide-left": "Sola kayma",
  "slide-up": "Yukarı kayma",
};

export function getTransitionStyle(type: SceneTransitionType, frame: number, durationInFrames: number): CSSProperties | null {
  if (type === "none" || durationInFrames <= 0) return null;
  const progress = Math.max(0, Math.min(1, frame / durationInFrames));
  if (progress >= 1) return null;
  const eased = 1 - Math.pow(1 - progress, 3);
  if (type === "fade") return { opacity: eased };
  if (type === "slide-left") return { transform: `translateX(${((1 - eased) * 100).toFixed(3)}%)` };
  return { transform: `translateY(${((1 - eased) * 100).toFixed(3)}%)` };
}
