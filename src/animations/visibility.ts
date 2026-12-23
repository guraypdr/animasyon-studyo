export type PreAnimationVisibility = "hidden" | "visible";

export function shouldHideBeforeAnimation(frame: number, animationStartFrame: number, visibility: PreAnimationVisibility) {
  return visibility === "hidden" && frame < animationStartFrame;
}
