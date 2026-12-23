import { describe, expect, it } from "vitest";
import { DEFAULT_SCENE_BACKGROUND, DEFAULT_SCENE_TRANSITION, projectSchema, sceneSchema } from "./project";

describe("scene background and transition schema", () => {
  it("fills background and transition defaults for older scenes", () => {
    const parsed = sceneSchema.safeParse({ id: "s1", name: "Eski sahne", width: 1280, height: 720, objects: [] });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.backgroundType).toBe(DEFAULT_SCENE_BACKGROUND.type);
    expect(parsed.data.backgroundColor).toBe(DEFAULT_SCENE_BACKGROUND.color);
    expect(parsed.data.backgroundEndColor).toBe(DEFAULT_SCENE_BACKGROUND.endColor);
    expect(parsed.data.backgroundAngle).toBe(DEFAULT_SCENE_BACKGROUND.angle);
    expect(parsed.data.transition).toEqual(DEFAULT_SCENE_TRANSITION);
  });

  it("validates colors, gradient angle and transition values", () => {
    const base = { id: "s1", name: "Sahne", width: 1280, height: 720, objects: [] };
    expect(sceneSchema.safeParse({ ...base, backgroundColor: "red" }).success).toBe(false);
    expect(sceneSchema.safeParse({ ...base, backgroundEndColor: "#12345" }).success).toBe(false);
    expect(sceneSchema.safeParse({ ...base, backgroundAngle: 361 }).success).toBe(false);
    expect(sceneSchema.safeParse({ ...base, transition: { type: "fade", duration: 0.1 } }).success).toBe(false);
    expect(sceneSchema.safeParse({ ...base, transition: { type: "fade", duration: 2.1 } }).success).toBe(false);
    expect(sceneSchema.safeParse({ ...base, transition: { type: "zoom", duration: 0.5 } }).success).toBe(false);
    const partial = sceneSchema.safeParse({ ...base, backgroundType: "solid", backgroundColor: "#102030", transition: { type: "slide-left" } });
    expect(partial.success).toBe(true);
    if (!partial.success) return;
    expect(partial.data.backgroundType).toBe("solid");
    expect(partial.data.backgroundColor).toBe("#102030");
    expect(partial.data.transition).toEqual({ type: "slide-left", duration: 0.6 });
  });

  it("fills scene defaults inside imported projects", () => {
    const parsed = projectSchema.safeParse({
      id: "p",
      name: "Eski proje",
      fps: 30,
      scenes: [{ id: "s", name: "Sahne 1", width: 1280, height: 720, objects: [] }],
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) return;
    expect(parsed.data.scenes[0]!.backgroundType).toBe(DEFAULT_SCENE_BACKGROUND.type);
    expect(parsed.data.scenes[0]!.transition).toEqual(DEFAULT_SCENE_TRANSITION);
  });
});
