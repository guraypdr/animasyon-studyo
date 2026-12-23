import type { Project, Scene } from "../schemas/project";
import { getObjectAnimationDuration } from "../animations/timing";

export type ProjectTimelineEntry = {
  scene: Scene;
  index: number;
  from: number;
  contentDuration: number;
  transitionInFrames: number;
  transitionOutFrames: number;
};

export function getSceneDurationInFrames(scene: Scene, fps: number) {
  const sceneSeconds = Math.max(6, ...scene.objects.map(object =>
    object.delay
    + getObjectAnimationDuration(object)
    + object.holdDuration
    + (object.endBehavior === "exit" ? object.exitDelay + object.exitDuration : 0)
    + 1,
  ));
  return Math.ceil(sceneSeconds * fps);
}

export function getTransitionInFrames(scene: Scene, fps: number) {
  if (scene.transition.type === "none") return 0;
  return Math.max(1, Math.round(scene.transition.duration * fps));
}

export function getTransitionOutFrames(scene: Scene, nextScene: Scene | undefined, fps: number) {
  if (!nextScene) return 0;
  const requested = getTransitionInFrames(nextScene, fps);
  if (requested === 0) return 0;
  return Math.min(
    requested,
    Math.floor(getSceneDurationInFrames(scene, fps) / 2),
    Math.floor(getSceneDurationInFrames(nextScene, fps) / 2),
  );
}

export function getSceneHoldFrame(contentDuration: number, transitionOutFrames: number) {
  return Math.max(0, contentDuration - transitionOutFrames - 1);
}

export function getProjectTimeline(project: Project): ProjectTimelineEntry[] {
  const contentDurations = project.scenes.map(scene => getSceneDurationInFrames(scene, project.fps));
  const overlaps = project.scenes.map((scene, index) => getTransitionOutFrames(scene, project.scenes[index + 1], project.fps));
  let from = 0;
  return project.scenes.map((scene, index) => {
    const contentDuration = contentDurations[index]!;
    const transitionOutFrames = overlaps[index] ?? 0;
    const transitionInFrames = index === 0 ? 0 : overlaps[index - 1] ?? 0;
    const entry: ProjectTimelineEntry = { scene, index, from, contentDuration, transitionInFrames, transitionOutFrames };
    from += contentDuration - transitionOutFrames;
    return entry;
  });
}

export function getProjectDurationInFrames(project: Project) {
  const timeline = getProjectTimeline(project);
  const last = timeline.at(-1);
  return last ? last.from + last.contentDuration : 0;
}

export function getTransitionPreviewFrames(previousScene: Scene, scene: Scene, fps: number) {
  return {
    lead: Math.max(1, Math.round(fps * 0.5)),
    transition: getTransitionOutFrames(previousScene, scene, fps),
    settle: Math.max(1, Math.round(fps * 0.6)),
  };
}

export function getTransitionPreviewDuration(previousScene: Scene, scene: Scene, fps: number) {
  const frames = getTransitionPreviewFrames(previousScene, scene, fps);
  return frames.lead + frames.transition + frames.settle;
}
