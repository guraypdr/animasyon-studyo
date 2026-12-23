import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { Scene } from "../schemas/project";
import { SceneComposition } from "./SceneComposition";
import { SceneTransitionFrame } from "./SceneTransitionFrame";
import { getSceneDurationInFrames, getSceneHoldFrame, getTransitionPreviewFrames } from "./sceneTimeline";

export { getTransitionPreviewDuration } from "./sceneTimeline";

export function TransitionPreviewComposition({
  previousScene,
  scene,
  fps,
}: {
  previousScene: Scene;
  scene: Scene;
  fps: number;
}) {
  const frame = useCurrentFrame();
  const { lead, transition } = getTransitionPreviewFrames(previousScene, scene, fps);
  const localFrame = frame - lead;
  const previousHoldFrame = getSceneHoldFrame(getSceneDurationInFrames(previousScene, fps), transition);
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#0b1020" }}>
      {localFrame < transition && <SceneComposition scene={previousScene} localFrame={previousHoldFrame} />}
      {localFrame >= 0 && (
        <SceneTransitionFrame type={scene.transition.type} durationInFrames={transition} localFrame={Math.max(0, localFrame)}>
          <SceneComposition scene={scene} localFrame={Math.max(0, localFrame)} />
        </SceneTransitionFrame>
      )}
    </AbsoluteFill>
  );
}
