import type { SceneObject } from "../schemas/project";

export type ResizeHandle = "nw" | "ne" | "sw" | "se";
export type CanvasRect = { x: number; y: number; width: number; height: number };

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const pixel = (value: number) => Math.round(value);

export function moveObjectRect(object: SceneObject, deltaX: number, deltaY: number): Pick<CanvasRect, "x" | "y"> {
  return {
    x: pixel(clamp(object.x + deltaX, 0, 1280 - object.width)),
    y: pixel(clamp(object.y + deltaY, 0, 720 - object.height)),
  };
}

export function resizeObjectRect(object: SceneObject, handle: ResizeHandle, deltaX: number, deltaY: number): CanvasRect {
  const movesWest = handle.includes("w");
  const movesNorth = handle.includes("n");
  const anchorX = movesWest ? object.x + object.width : object.x;
  const anchorY = movesNorth ? object.y + object.height : object.y;
  const minWidth = object.type === "chart" || object.type === "table" ? 260 : object.type === "number" ? 100 : 40;
  const minHeight = object.type === "chart" ? 220 : object.type === "table" ? 140 : 32;
  const maxWidth = movesWest ? anchorX : 1280 - anchorX;
  const maxHeight = movesNorth ? anchorY : 720 - anchorY;
  const rawWidth = movesWest ? object.width - deltaX : object.width + deltaX;
  const rawHeight = movesNorth ? object.height - deltaY : object.height + deltaY;

  let width: number;
  let height: number;
  if (object.type === "chart") {
    const proposedScaleX = rawWidth / object.width;
    const proposedScaleY = rawHeight / object.height;
    const proposedScale = Math.abs(proposedScaleX - 1) >= Math.abs(proposedScaleY - 1) ? proposedScaleX : proposedScaleY;
    const minScale = Math.max(minWidth / object.width, minHeight / object.height);
    const maxScale = Math.min(maxWidth / object.width, maxHeight / object.height);
    const scale = clamp(proposedScale, minScale, Math.max(minScale, maxScale));
    width = object.width * scale;
    height = object.height * scale;
  } else {
    width = clamp(rawWidth, minWidth, maxWidth);
    height = clamp(rawHeight, minHeight, maxHeight);
  }

  width = pixel(width);
  height = pixel(height);
  const x = pixel(movesWest ? anchorX - width : anchorX);
  const y = pixel(movesNorth ? anchorY - height : anchorY);
  return { x, y, width, height };
}
