import type { AnimationCategory, AnimationDefinition } from "../types";
import { textAnimations } from "../text";
import { numberAnimations } from "../number";
import { chartAnimations } from "../chart";
import { lineChartAnimations } from "../chart/line";
import { areaChartAnimations } from "../chart/area";
import { horizontalBarAnimations } from "../chart/horizontalBar";
import { pieChartAnimations } from "../chart/pie";
import { tableAnimations } from "../table";
import { shapeAnimations } from "../shape";
import { imageAnimations } from "../image";

const registry = new Map<string, AnimationDefinition>();

export function registerAnimation(definition: AnimationDefinition) {
  if (registry.has(definition.id)) throw new Error(`Animation already registered: ${definition.id}`);
  registry.set(definition.id, definition);
}

[
  ...textAnimations,
  ...numberAnimations,
  ...chartAnimations,
  ...lineChartAnimations,
  ...areaChartAnimations,
  ...horizontalBarAnimations,
  ...pieChartAnimations,
  ...tableAnimations,
  ...shapeAnimations,
  ...imageAnimations,
].forEach(registerAnimation);

export const getAnimation = (id: string) => registry.get(id);
export const listAnimations = (category?: AnimationCategory, variant?: string) =>
  [...registry.values()].filter(item =>
    (!category || item.category === category) &&
    (!variant || !item.variant || item.variant === variant),
  );
