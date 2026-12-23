import type { CSSProperties } from "react";
import type { Scene } from "../schemas/project";

type SceneBackgroundFields = Pick<Scene, "backgroundType" | "backgroundColor" | "backgroundEndColor" | "backgroundAngle">;
type SceneToneFields = Pick<Scene, "backgroundType" | "backgroundColor" | "backgroundEndColor">;

export function getSceneBackgroundStyle(scene: SceneBackgroundFields): CSSProperties {
  if (scene.backgroundType === "gradient") {
    return { background: `linear-gradient(${scene.backgroundAngle}deg, ${scene.backgroundColor}, ${scene.backgroundEndColor})` };
  }
  return { background: scene.backgroundColor };
}

function relativeLuminance(hex: string) {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return 1;
  const value = Number.parseInt(match[1]!, 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const linear = channels.map(channel => {
    const normalized = channel / 255;
    return normalized <= 0.03928 ? normalized / 12.92 : Math.pow((normalized + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
}

export function isDarkSceneBackground(scene: SceneToneFields) {
  const luminance = scene.backgroundType === "gradient"
    ? (relativeLuminance(scene.backgroundColor) + relativeLuminance(scene.backgroundEndColor)) / 2
    : relativeLuminance(scene.backgroundColor);
  return luminance < 0.35;
}

export function getSceneWatermarkColor(scene: SceneToneFields) {
  return isDarkSceneBackground(scene) ? "rgba(255, 255, 255, .5)" : "#a3acc0";
}
