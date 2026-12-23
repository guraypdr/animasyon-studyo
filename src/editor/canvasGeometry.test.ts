import { describe, expect, it } from "vitest";
import { moveObjectRect, resizeObjectRect } from "./canvasGeometry";
import type { ChartObject, TextObject } from "../schemas/project";

const text: TextObject = {
  id: "text", type: "text", x: 100, y: 120, width: 300, height: 100,
  animationId: "text-scale", duration: 1, delay: 0, holdDuration: 2,
  preAnimationVisibility: "hidden", endBehavior: "hold", exitAnimationId: "fade", exitDuration: 0.8, exitDelay: 0, easingType: "ease-in-out", content: "Demo",
  fontFamily: "Arial", fontSize: 24, color: "#000000", fontWeight: 700, align: "left",
};

const chart: ChartObject = {
  id: "chart", type: "chart", x: 200, y: 100, width: 600, height: 400,
  chartType: "column",
  animationId: "chart-rise-sequence", duration: 1, delay: 0, holdDuration: 2,
  preAnimationVisibility: "hidden", endBehavior: "hold", exitAnimationId: "fade", exitDuration: 0.8, exitDelay: 0, easingType: "ease-in-out", title: "Test",
  titleAnimationId: "none", axisAnimationId: "none", captionAnimationId: "none",
  minValue: 0, maxValue: 100, autoScale: true, color: "#000000",
  data: [{ id: "a", label: "A", value: 10 }, { id: "b", label: "B", value: 20 }],
};

describe("canvas manipulation geometry", () => {
  it("keeps moved objects within the scene", () => {
    expect(moveObjectRect(text, 2000, -300)).toEqual({ x: 980, y: 0 });
  });

  it("resizes text while preserving the opposite corner and minimum dimensions", () => {
    expect(resizeObjectRect(text, "se", -500, -500)).toEqual({ x: 100, y: 120, width: 40, height: 32 });
  });

  it("preserves chart proportions while resizing", () => {
    const resized = resizeObjectRect(chart, "se", 120, 0);
    expect(resized.width / resized.height).toBeCloseTo(1.5);
    expect(resized.x).toBe(200);
    expect(resized.y).toBe(100);
  });
});
