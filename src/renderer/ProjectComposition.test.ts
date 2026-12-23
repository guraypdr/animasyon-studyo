import { describe, expect, it } from "vitest";
import { getProjectDurationInFrames, getProjectTimeline, getSceneDurationInFrames } from "./ProjectComposition";
import { getSceneHoldFrame, getTransitionInFrames, getTransitionPreviewDuration } from "./sceneTimeline";
import { getTransitionStyle } from "./sceneTransition";
import { getSceneBackgroundStyle, getSceneWatermarkColor } from "./sceneBackground";
import { DEFAULT_SCENE_BACKGROUND, DEFAULT_SCENE_TRANSITION, type Project, type Scene, type SceneTransitionType } from "../schemas/project";

const emptyScene: Scene = {
  id: "scene-1",
  name: "Sahne 1",
  width: 1280,
  height: 720,
  objects: [],
  backgroundType: DEFAULT_SCENE_BACKGROUND.type,
  backgroundColor: DEFAULT_SCENE_BACKGROUND.color,
  backgroundEndColor: DEFAULT_SCENE_BACKGROUND.endColor,
  backgroundAngle: DEFAULT_SCENE_BACKGROUND.angle,
  transition: { ...DEFAULT_SCENE_TRANSITION },
};

const sceneWithTransition = (scene: Scene, type: SceneTransitionType, duration = 0.6): Scene => ({
  ...scene,
  transition: { type, duration },
});

describe("project render sequencing", () => {
  it("uses the editor's six-second minimum for scene duration", () => {
    expect(getSceneDurationInFrames(emptyScene, 30)).toBe(180);
  });

  it("sums scene frame lengths when there are no transitions", () => {
    const project: Project = {
      id: "project",
      name: "Export test",
      fps: 30,
      scenes: [emptyScene, { ...emptyScene, id: "scene-2", name: "Sahne 2" }],
    };
    expect(getProjectDurationInFrames(project)).toBe(360);
  });

  it("overlaps consecutive scenes only during the incoming transition", () => {
    const second = sceneWithTransition({ ...emptyScene, id: "scene-2", name: "Sahne 2" }, "fade", 0.6);
    const third = sceneWithTransition({ ...emptyScene, id: "scene-3", name: "Sahne 3" }, "slide-left", 1.2);
    const project: Project = { id: "project", name: "Geçişli", fps: 30, scenes: [emptyScene, second, third] };

    const timeline = getProjectTimeline(project);
    expect(timeline.map(entry => entry.from)).toEqual([0, 162, 306]);
    expect(timeline.map(entry => entry.transitionInFrames)).toEqual([0, 18, 36]);
    expect(timeline.map(entry => entry.transitionOutFrames)).toEqual([18, 36, 0]);
    expect(getProjectDurationInFrames(project)).toBe(486);
    expect(getSceneHoldFrame(timeline[0]!.contentDuration, timeline[0]!.transitionOutFrames)).toBe(161);
  });

  it("ignores a transition configured on the first scene", () => {
    const first = sceneWithTransition(emptyScene, "fade", 0.8);
    const second = { ...emptyScene, id: "scene-2", name: "Sahne 2" };
    const project: Project = { id: "project", name: "İlk sahne", fps: 30, scenes: [first, second] };
    const timeline = getProjectTimeline(project);
    expect(timeline[0]!.transitionInFrames).toBe(0);
    expect(timeline[1]!.from).toBe(180);
    expect(getProjectDurationInFrames(project)).toBe(360);
  });

  it("computes transition frames and a bounded preview duration", () => {
    const fade = sceneWithTransition(emptyScene, "fade", 0.6);
    expect(getTransitionInFrames(emptyScene, 30)).toBe(0);
    expect(getTransitionInFrames(fade, 30)).toBe(18);
    expect(getTransitionInFrames(fade, 24)).toBe(14);
    expect(getTransitionPreviewDuration(emptyScene, fade, 30)).toBe(15 + 18 + 18);
  });
});

describe("scene transition styles", () => {
  it("returns no style for cut transitions or completed transitions", () => {
    expect(getTransitionStyle("none", 5, 18)).toBeNull();
    expect(getTransitionStyle("fade", 18, 18)).toBeNull();
    expect(getTransitionStyle("fade", 30, 18)).toBeNull();
    expect(getTransitionStyle("fade", 0, 0)).toBeNull();
  });

  it("fades or slides the incoming scene with an ease-out curve", () => {
    expect(getTransitionStyle("fade", 0, 18)).toEqual({ opacity: 0 });
    const halfFade = getTransitionStyle("fade", 9, 18);
    expect(halfFade?.opacity).toBeCloseTo(0.875);
    expect(getTransitionStyle("slide-left", 0, 18)).toEqual({ transform: "translateX(100.000%)" });
    expect(getTransitionStyle("slide-left", 9, 18)).toEqual({ transform: "translateX(12.500%)" });
    expect(getTransitionStyle("slide-up", 0, 18)).toEqual({ transform: "translateY(100.000%)" });
  });
});

describe("scene background rendering", () => {
  it("builds solid and gradient backgrounds", () => {
    expect(getSceneBackgroundStyle({ ...emptyScene, backgroundType: "solid", backgroundColor: "#102030" })).toEqual({ background: "#102030" });
    expect(getSceneBackgroundStyle(emptyScene)).toEqual({
      background: `linear-gradient(${DEFAULT_SCENE_BACKGROUND.angle}deg, ${DEFAULT_SCENE_BACKGROUND.color}, ${DEFAULT_SCENE_BACKGROUND.endColor})`,
    });
  });

  it("switches the watermark tone for dark backgrounds", () => {
    expect(getSceneWatermarkColor(emptyScene)).toBe("#a3acc0");
    expect(getSceneWatermarkColor({ ...emptyScene, backgroundType: "solid", backgroundColor: "#0f172a" })).toBe("rgba(255, 255, 255, .5)");
    expect(getSceneWatermarkColor({ ...emptyScene, backgroundType: "gradient", backgroundColor: "#0f172a", backgroundEndColor: "#1e293b" })).toBe("rgba(255, 255, 255, .5)");
  });
});
