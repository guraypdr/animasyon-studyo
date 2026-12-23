import { describe, expect, it } from "vitest";
import { DEFAULT_SCENE_BACKGROUND, DEFAULT_SCENE_TRANSITION, projectSchema, sceneSchema } from "./project";
import { sceneObjectSchema } from "./project";

describe("scene background and transition schema", () => {
  it("fills separate chart text animation defaults for older charts", () => {
    const parsed = sceneObjectSchema.parse({
      id: "chart", type: "chart", x: 100, y: 100, width: 600, height: 400,
      chartType: "column", animationId: "chart-rise-sequence", duration: 1, delay: 0,
      title: "Grafik", minValue: 0, maxValue: 100, autoScale: true, color: "#5578f6",
      data: [{ id: "a", label: "A", value: 30 }, { id: "b", label: "B", value: 70 }],
    });
    expect(parsed).toMatchObject({
      titleAnimationId: "none",
      axisAnimationId: "none",
      captionAnimationId: "none",
    });
  });
  it("fills table border and cell color defaults for older projects", () => {
    const parsed = sceneObjectSchema.parse({
      id: "table", type: "table", x: 100, y: 100, width: 600, height: 300,
      animationId: "table-fade", duration: 1, delay: 0,
      title: "Tablo", headers: ["A", "B"],
      rows: [{ id: "row", cells: ["1", "2"] }],
      color: "#25314a", headerColor: "#4c67f2", backgroundColor: "#ffffff", fontSize: 16,
    });
    expect(parsed).toMatchObject({
      type: "table",
      borderStyle: "solid",
      borderColor: "#e8ebf2",
      borderWidth: 1,
      cellBackgroundColor: "#ffffff",
      zebraBackgroundColor: "#f6f8fc",
      titleAnimationId: "none",
      headerAnimationId: "none",
    });
  });

  it("validates audio objects and fills volume and loop defaults", () => {
    const parsed = sceneObjectSchema.parse({
      id: "audio", type: "audio", x: 0, y: 0, width: 40, height: 32,
      animationId: "none", duration: 0.2, delay: 0, holdDuration: 0,
      preAnimationVisibility: "hidden", endBehavior: "hold",
      exitAnimationId: "none", exitDuration: 0.2, exitDelay: 0,
      easingType: "linear", src: "data:audio/mpeg;base64,AAAA",
    });
    expect(parsed).toMatchObject({ type: "audio", name: "Ses", volume: 0.8, loop: false });
  });
  it("validates image objects and fills image defaults", () => {
    const parsed = sceneObjectSchema.parse({
      id: "image", type: "image", x: 100, y: 100, width: 640, height: 360,
      animationId: "image-fade", duration: 1.2, delay: 0, holdDuration: 2,
      preAnimationVisibility: "hidden", endBehavior: "hold",
      exitAnimationId: "fade", exitDuration: 0.8, exitDelay: 0,
      easingType: "ease-in-out", src: "data:image/png;base64,AAAA",
    });
    expect(parsed).toMatchObject({
      type: "image",
      name: "Görsel",
      fit: "cover",
      opacity: 1,
      borderRadius: 0,
      brightness: 100,
      contrast: 100,
      saturation: 100,
      blur: 0,
    });
    expect(sceneObjectSchema.safeParse({
      ...parsed,
      src: "",
    }).success).toBe(false);
  });
  it("fills backward-compatible exit defaults for existing objects", () => {
    const parsed = sceneObjectSchema.parse({
      id: "text", type: "text", x: 0, y: 0, width: 300, height: 100,
      animationId: "text-scale", duration: 1, delay: 0, holdDuration: 2,
      preAnimationVisibility: "hidden", content: "Merhaba",
      fontFamily: "Arial", fontSize: 24, color: "#000000", fontWeight: 700, align: "left",
    });
    expect(parsed).toMatchObject({
      endBehavior: "hold",
      easingType: "ease-in-out",
      exitAnimationId: "fade",
      exitDuration: 0.8,
      exitDelay: 0,
    });
  });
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
