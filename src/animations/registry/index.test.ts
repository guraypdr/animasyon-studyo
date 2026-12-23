import { describe, expect, it } from "vitest";
import { getAnimation, listAnimations } from "./index";
import { projectSchema, sceneObjectSchema } from "../../schemas/project";
import { shouldHideBeforeAnimation } from "../visibility";

describe("animation registry", () => {
  it("lists the built-in animation modules by content type", () => {
    expect(listAnimations("text")).toHaveLength(27);
    expect(listAnimations("number")).toHaveLength(14);
    expect(listAnimations("chart")).toHaveLength(24);
    expect(listAnimations("chart", "column")).toHaveLength(8);
    expect(listAnimations("chart", "line")).toHaveLength(4);
    expect(listAnimations("chart", "area")).toHaveLength(4);
    expect(listAnimations("chart", "horizontal-bar")).toHaveLength(4);
    expect(listAnimations("chart", "pie")).toHaveLength(4);
    expect(listAnimations("table")).toHaveLength(13);
    expect(listAnimations("shape")).toHaveLength(18);
    expect(getAnimation("text-slide-left")?.evaluate(0).translateX).toBe(-180);
    expect(getAnimation("text-words-slide")?.evaluate(0)).toMatchObject({ opacity: 1, revealed: 0 });
    expect(getAnimation("text-words-slide")?.evaluate(1).revealed).toBe(1);
    expect(getAnimation("text-words-slide-reverse")).toMatchObject({ category: "text", name: "Kelimeler sırayla kayarak (ters yön)" });
    expect(getAnimation("text-slide-up")?.evaluate(0).translateY).toBe(-180);
    expect(getAnimation("text-slide-down")?.evaluate(0).translateY).toBe(180);
    expect(getAnimation("text-blur")?.evaluate(0).blur).toBe(14);
    expect(getAnimation("text-scale-rotate")?.evaluate(0).rotation).toBe(-12);
    expect(getAnimation("text-scratchy-film")?.evaluate(0.5).opacity).toBeGreaterThan(0);
    expect(getAnimation("text-words-blur")?.evaluate(0.5).revealed).toBe(0.5);
    expect(getAnimation("text-foggy-in")?.evaluate(0).blur).toBe(24);
    expect(getAnimation("text-clockwise-entry")?.evaluate(0).rotation).toBe(360);
    expect(getAnimation("text-bounce")?.evaluate(1).scale).toBe(1);
    expect(getAnimation("text-exposure")?.evaluate(0).brightness).toBe(1.8);
    expect(getAnimation("text-back-flip")?.evaluate(0).rotationY).toBe(180);
    expect(getAnimation("text-letters-draw-thicken")?.evaluate(1).revealed).toBe(1);
    expect(getAnimation("number-slide-up")?.evaluate(0).translateY).toBe(-80);
    expect(getAnimation("number-digital")).toMatchObject({ category: "number", name: "Dijital sayaç" });
    expect(getAnimation("number-random-target")?.evaluate(1).revealed).toBe(1);
    expect(getAnimation("number-digits-scroll")).toBeDefined();
    expect(getAnimation("table-cells")).toMatchObject({ category: "table", name: "Hücreler tek tek gelsin" });
    expect(getAnimation("table-header-first")?.evaluate(1).revealed).toBe(1);
    expect(getAnimation("table-columns-wave")).toBeDefined();
    expect(getAnimation("table-center-expand")?.evaluate(0).scaleX).toBeCloseTo(0.15);
    expect(getAnimation("table-row-center-expand")?.evaluate(0).scaleX).toBeCloseTo(0.04);
    expect(getAnimation("table-border-draw")?.evaluate(1).revealed).toBe(1);
    expect(getAnimation("table-row-slide-right")?.evaluate(0).translateX).toBe(160);
    expect(getAnimation("table-row-slide-left")?.evaluate(0).translateX).toBe(-160);
    expect(getAnimation("table-columns-vertical-down")?.evaluate(0).translateY).toBe(-160);
    expect(getAnimation("table-columns-vertical-up")?.evaluate(0).translateY).toBe(160);
    expect(getAnimation("chart-column-wave")).toMatchObject({ category: "chart", variant: "column" });
    expect(getAnimation("chart-line-points-reverse")).toBeDefined();
    expect(getAnimation("chart-area-sweep")?.evaluate(1).clip).toBe("inset(0 0% 0 0)");
    expect(getAnimation("chart-hbar-wave")).toBeDefined();
    expect(getAnimation("chart-pie-reverse")).toBeDefined();
    expect(getAnimation("shape-slide-right")?.evaluate(0).translateX).toBe(220);
    expect(getAnimation("shape-center-expand")?.evaluate(0).scaleX).toBeCloseTo(0.08);
    expect(getAnimation("shape-spin-reverse")?.evaluate(0).rotation).toBe(140);
    expect(getAnimation("shape-spiral")?.evaluate(1).rotation).toBe(0);
    expect(getAnimation("shape-circle-draw")?.evaluate(1).revealed).toBe(1);
    expect(getAnimation("shape-square-draw")?.evaluate(0.5).revealed).toBe(0.5);
    expect(getAnimation("shape-draw-outline")?.evaluate(1).revealed).toBe(1);
    expect(listAnimations("image")).toHaveLength(10);
    expect(getAnimation("image-blur-clear")?.evaluate(0).blur).toBe(18);
    expect(getAnimation("image-mask-left")).toBeDefined();
    expect(getAnimation("image-3d-turn")).toBeDefined();
    expect(getAnimation("shape-draw")?.evaluate(0.5).revealed).toBe(0.5);
    const boxOpen = getAnimation("shape-box-open")?.evaluate(0.25);
    expect(boxOpen?.scaleX).toBeCloseTo(0.2);
    expect(boxOpen?.scale).toBeUndefined();
    expect(boxOpen?.opacity).toBe(1);
    expect(getAnimation("shape-box-open")?.evaluate(0).scaleX).toBeCloseTo(0.12);
    expect(getAnimation("shape-box-open")?.evaluate(1).scaleX).toBe(1);
    expect(getAnimation("shape-box-open")?.evaluate(1).scaleY).toBeUndefined();
  });

  it("rejects chart data outside the supported category count", () => {
    const validBase = {
      id: "chart", type: "chart", x: 0, y: 0, width: 800, height: 400,
      animationId: "chart-rise-sequence", duration: 2, delay: 0, title: "Demo",
      minValue: 0, maxValue: 10, autoScale: true, color: "#000000",
    };
    expect(sceneObjectSchema.safeParse({ ...validBase, data: [{ id: "a", label: "A", value: 2 }] }).success).toBe(false);
    expect(sceneObjectSchema.safeParse({ ...validBase, data: [{ id: "a", label: "A", value: 2 }, { id: "b", label: "B", value: 3 }] }).success).toBe(true);
  });

  it("prevents objects from extending beyond the 16:9 scene", () => {
    const result = sceneObjectSchema.safeParse({
      id: "safe-text", type: "text", x: 1200, y: 80, width: 120, height: 100,
      animationId: "text-scale", duration: 1.5, delay: 0, content: "Demo",
      fontFamily: "Arial", fontSize: 24, color: "#000000", fontWeight: 700, align: "left",
    });
    expect(result.success).toBe(false);
  });

  it("requires globally unique scene and object IDs", () => {
    const object = {
      id: "shared-id", type: "text", x: 20, y: 20, width: 200, height: 80,
      animationId: "text-scale", duration: 1, delay: 0, content: "Demo",
      fontFamily: "Arial", fontSize: 24, color: "#000000", fontWeight: 700, align: "left",
    };
    const duplicateProject = {
      id: "project", name: "Test", fps: 30,
      scenes: [
        { id: "scene-1", name: "One", width: 1280, height: 720, objects: [object] },
        { id: "scene-2", name: "Two", width: 1280, height: 720, objects: [object] },
      ],
    };
    expect(projectSchema.safeParse(duplicateProject).success).toBe(false);
  });

  it("defaults older scene objects to staying visible after their animation", () => {
    const object = {
      id: "legacy-text", type: "text", x: 20, y: 20, width: 200, height: 80,
      animationId: "text-scale", duration: 1, delay: 0, content: "Demo",
      fontFamily: "Arial", fontSize: 24, color: "#000000", fontWeight: 700, align: "left",
    };
    const result = sceneObjectSchema.safeParse(object);
    expect(result.success && result.data.endBehavior).toBe("hold");
    expect(result.success && result.data.holdDuration).toBe(2);
    expect(result.success && result.data.preAnimationVisibility).toBe("hidden");
  });

  it("validates table column and cell data", () => {
    const table = {
      id: "table", type: "table", x: 100, y: 100, width: 600, height: 300,
      animationId: "table-rows", duration: 2, delay: 0, holdDuration: 2,
      preAnimationVisibility: "hidden", endBehavior: "hold", easingType: "ease-in-out",
      title: "Test", headers: ["Konu", "Durum"],
      rows: [{ id: "row-1", cells: ["Metin", "Tamam"] }],
      color: "#222222", headerColor: "#5566ee", backgroundColor: "#ffffff", fontSize: 16,
    };
    expect(sceneObjectSchema.safeParse(table).success).toBe(true);
    expect(sceneObjectSchema.safeParse({ ...table, rows: [{ id: "row-1", cells: ["Yalnızca bir hücre"] }] }).success).toBe(false);
    expect(sceneObjectSchema.safeParse({ ...table, columnWidths: [40, 60], columnAlignments: ["left", "right"] }).success).toBe(true);
    expect(sceneObjectSchema.safeParse({ ...table, columnWidths: [40, 50] }).success).toBe(false);
    expect(sceneObjectSchema.safeParse({ ...table, columnWidths: [40] }).success).toBe(false);
    expect(sceneObjectSchema.safeParse({ ...table, columnAlignments: ["left"] }).success).toBe(false);
  });

  it("rejects non-positive values in a pie chart", () => {
    const pie = {
      id: "pie", type: "chart", x: 0, y: 0, width: 800, height: 400, chartType: "pie",
      animationId: "chart-pie-sweep", duration: 2, delay: 0, title: "Dağılım",
      minValue: 0, maxValue: 10, autoScale: true, color: "#5578f6",
      data: [{ id: "a", label: "A", value: 2 }, { id: "b", label: "B", value: 3 }],
    };
    expect(sceneObjectSchema.safeParse(pie).success).toBe(true);
    expect(sceneObjectSchema.safeParse({ ...pie, data: [{ id: "a", label: "A", value: 2 }, { id: "b", label: "B", value: 0 }] }).success).toBe(false);
  });

  it("validates shape objects and rejects unknown shape kinds", () => {
    const shape = {
      id: "shape", type: "shape", x: 100, y: 100, width: 200, height: 200,
      animationId: "shape-fade-scale", duration: 1.5, delay: 0,
      shapeKind: "star", fillMode: "outline", color: "#5578f6", strokeWidth: 10,
    };
    const parsed = sceneObjectSchema.safeParse(shape);
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.type === "shape" ? parsed.data.holdDuration : null).toBe(2);
    expect(sceneObjectSchema.safeParse({ ...shape, shapeKind: "unknown" }).success).toBe(false);
    expect(sceneObjectSchema.safeParse({ ...shape, strokeWidth: 1 }).success).toBe(false);
    expect(parsed.success && "text" in parsed.data).toBe(false);
  });

  it("can hide an object until its delayed animation starts", () => {
    expect(shouldHideBeforeAnimation(29, 30, "hidden")).toBe(true);
    expect(shouldHideBeforeAnimation(30, 30, "hidden")).toBe(false);
    expect(shouldHideBeforeAnimation(29, 30, "visible")).toBe(false);
  });
});
