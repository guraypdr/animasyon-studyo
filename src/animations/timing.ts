import type { SceneObject, TextBoxObject } from "../schemas/project";

export function isTextBoxObject(object: SceneObject): object is TextBoxObject {
  return object.type === "text-box";
}

export function getObjectAnimationDuration(object: SceneObject): number {
  return object.type === "text-box" ? object.duration + object.textDuration : object.duration;
}

export function getObjectClipDuration(object: SceneObject): number {
  const animationDuration = getObjectAnimationDuration(object);
  const exitDuration = object.endBehavior === "exit" ? object.exitDelay + object.exitDuration : 0;
  return animationDuration + object.holdDuration + exitDuration;
}
