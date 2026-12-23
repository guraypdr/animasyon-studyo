import type { AnimationVisual } from "./types";
import type { SceneObject } from "../schemas/project";
import { getObjectAnimationDuration } from "./timing";
import { applyEasing } from "./createAnimation";

export type ExitState = {
  started: boolean;
  progress: number;
  visible: boolean;
};

export function getExitState(object: SceneObject, frame: number, fps: number): ExitState {
  if (object.endBehavior === "hold") {
    return { started: false, progress: 0, visible: true };
  }

  const entryDuration = getObjectAnimationDuration(object);
  const legacyHideFrame = (object.delay + entryDuration + object.holdDuration) * fps;
  if (object.endBehavior === "hide") {
    return frame >= legacyHideFrame
      ? { started: true, progress: 1, visible: false }
      : { started: false, progress: 0, visible: true };
  }

  const exitStartFrame = (object.delay + entryDuration + object.holdDuration + object.exitDelay) * fps;
  const exitDurationFrames = Math.max(1, object.exitDuration * fps);
  if (frame < exitStartFrame) {
    return { started: false, progress: 0, visible: true };
  }
  const progress = Math.max(0, Math.min(1, (frame - exitStartFrame) / exitDurationFrames));
  return { started: true, progress, visible: progress < 1 };
}

export function evaluateExit(object: SceneObject, progress: number): AnimationVisual {
  if (!progress || object.exitAnimationId === "none") return {};
  const eased = applyEasing(progress, object.easingType);

  if (object.exitAnimationId === "fade") {
    return { opacity: 1 - eased };
  }
  if (object.exitAnimationId === "slow-fade-out") {
    return { opacity: 1 - eased, blur: eased * 3 };
  }
  if (object.exitAnimationId === "slide-left") {
    return { opacity: 1 - eased, translateX: -160 * eased };
  }
  if (object.exitAnimationId === "slide-right") {
    return { opacity: 1 - eased, translateX: 160 * eased };
  }
  if (object.exitAnimationId === "slide-up") {
    return { opacity: 1 - eased, translateY: -160 * eased };
  }
  if (object.exitAnimationId === "slide-down") {
    return { opacity: 1 - eased, translateY: 160 * eased };
  }
  return { opacity: 1 - eased, scale: 1 - 0.35 * eased };
}
