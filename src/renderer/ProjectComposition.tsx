import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import type { Project } from "../schemas/project";
import { SceneComposition } from "./SceneComposition";
import { SceneTransitionFrame } from "./SceneTransitionFrame";
import { getProjectTimeline, getSceneHoldFrame, type ProjectTimelineEntry } from "./sceneTimeline";

export { getProjectDurationInFrames, getProjectTimeline, getSceneDurationInFrames } from "./sceneTimeline";

function SceneTimelineLayer({ entry }: { entry: ProjectTimelineEntry }) {
  const frame = useCurrentFrame();
  const holdFrame = getSceneHoldFrame(entry.contentDuration, entry.transitionOutFrames);
  const sceneFrame = entry.transitionOutFrames > 0 ? Math.min(frame, holdFrame) : frame;
  return (
    <SceneTransitionFrame type={entry.scene.transition.type} durationInFrames={entry.transitionInFrames}>
      <SceneComposition scene={entry.scene} localFrame={sceneFrame} />
    </SceneTransitionFrame>
  );
}

export function ProjectComposition({ project }: { project: Project }) {
  const timeline = getProjectTimeline(project);
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1020", overflow: "hidden" }}>
      {timeline.map(entry => (
        <Sequence key={entry.scene.id} from={entry.from} durationInFrames={entry.contentDuration}>
          <SceneTimelineLayer entry={entry} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
