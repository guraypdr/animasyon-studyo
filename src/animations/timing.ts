import type { SceneObject, TextBoxObject } from "../schemas/project";

export function isTextBoxObject(object: SceneObject): object is TextBoxObject {
  return object.type === "text-box";
}

export function getObjectAnimationDuration(object: SceneObject): number {
  return object.type === "text-box" ? object.duration + object.textDuration : object.duration;
}
