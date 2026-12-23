import type { SceneObject } from "../schemas/project";

export type AnimationCategory = "text" | "number" | "chart" | "table" | "shape" | "image" | "audio";
export type AnimationVisual = {
  opacity?: number;
  translateX?: number;
  translateY?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  clip?: string;
  revealed?: number;
  underline?: number;
  rotation?: number;
  blur?: number;
  brightness?: number;
  contrast?: number;
  rotationX?: number;
  rotationY?: number;
  strokeWidth?: number;
};

export type AnimationDefinition = {
  id: string;
  name: string;
  category: AnimationCategory;
  variant?: string;
  description: string;
  preview: string;
  supportedTypes: SceneObject["type"][];
  duration: { min: number; max: number; default: number };
  settings: { id: string; label: string; min: number; max: number; default: number }[];
  evaluate: (progress: number) => AnimationVisual;
};
