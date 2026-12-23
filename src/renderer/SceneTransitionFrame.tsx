import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import type { SceneTransitionType } from "../schemas/project";
import { getTransitionStyle } from "./sceneTransition";

export function SceneTransitionFrame({
  type,
  durationInFrames,
  localFrame,
  children,
}: {
  type: SceneTransitionType;
  durationInFrames: number;
  localFrame?: number;
  children: ReactNode;
}) {
  const frame = useCurrentFrame();
  const style = getTransitionStyle(type, localFrame ?? frame, durationInFrames);
  if (!style) return <>{children}</>;
  return <div style={{ position: "absolute", inset: 0, overflow: "hidden", ...style }}>{children}</div>;
}
