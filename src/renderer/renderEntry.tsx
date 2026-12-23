import { Composition, registerRoot } from "remotion";
import type { Project } from "../schemas/project";
import { DEFAULT_SCENE_BACKGROUND, DEFAULT_SCENE_TRANSITION } from "../schemas/project";
import { ProjectComposition, getProjectDurationInFrames } from "./ProjectComposition";

const defaultProject: Project = {
  id: "render-default",
  name: "Render",
  fps: 30,
  scenes: [{
    id: "render-scene",
    name: "Sahne 1",
    width: 1280,
    height: 720,
    objects: [],
    backgroundType: DEFAULT_SCENE_BACKGROUND.type,
    backgroundColor: DEFAULT_SCENE_BACKGROUND.color,
    backgroundEndColor: DEFAULT_SCENE_BACKGROUND.endColor,
    backgroundAngle: DEFAULT_SCENE_BACKGROUND.angle,
    transition: { ...DEFAULT_SCENE_TRANSITION },
  }],
};

function RemotionRoot() {
  return (
    <Composition
      id="AnimatedProject"
      component={ProjectComposition}
      width={3840}
      height={2160}
      fps={30}
      durationInFrames={180}
      defaultProps={{ project: defaultProject }}
      calculateMetadata={({ props }) => ({
        fps: props.project.fps,
        durationInFrames: getProjectDurationInFrames(props.project),
      })}
    />
  );
}

registerRoot(RemotionRoot);
