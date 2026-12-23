import { AbsoluteFill, Audio, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import type { Project } from "../schemas/project";
import { SceneComposition } from "./SceneComposition";
import { SceneTransitionFrame } from "./SceneTransitionFrame";
import { getProjectTimeline, getSceneHoldFrame, type ProjectTimelineEntry } from "./sceneTimeline";

export { getProjectDurationInFrames, getProjectTimeline, getSceneDurationInFrames } from "./sceneTimeline";

function SceneTimelineLayer({ entry }: { entry: ProjectTimelineEntry }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const holdFrame = getSceneHoldFrame(entry.contentDuration, entry.transitionOutFrames);
  const sceneFrame = entry.transitionOutFrames > 0 ? Math.min(frame, holdFrame) : frame;
  return (
    <>
      {entry.scene.objects.filter(object => object.type === "audio").map(object => (
        <Audio
          key={object.id}
          src={object.src}
          volume={object.volume}
          loop={object.loop}
          startFrom={Math.max(0, Math.round(object.delay * fps))}
        />
      ))}
      <SceneTransitionFrame type={entry.scene.transition.type} durationInFrames={entry.transitionInFrames}>
        <SceneComposition scene={entry.scene} localFrame={sceneFrame} />
      </SceneTransitionFrame>
    </>
  );
}

export function ProjectComposition({ project }: { project: Project }) {
  const timeline = getProjectTimeline(project);
  const { width } = useVideoConfig();
  const scaleX = width / 1280;
  return (
    <AbsoluteFill style={{ backgroundColor: "#0b1020", overflow: "hidden" }}>
      {timeline.map(entry => (
        <Sequence key={entry.scene.id} from={entry.from} durationInFrames={entry.contentDuration}>
          <div style={{
            position: "absolute",
            inset: 0,
            width: 1280,
            height: 720,
            zoom: scaleX,
          }}>
            <SceneTimelineLayer entry={entry} />
          </div>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
}
