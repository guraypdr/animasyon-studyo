import { describe, expect, it } from "vitest";
import { getShapeLabel, isStrokeShape, shapeKindCatalog } from "./catalog";
import { getStarPath, solidShapePaths, strokeShapePaths } from "./geometry";

describe("shape catalog", () => {
  it("provides rendering geometry and a label for every catalog entry", () => {
    for (const item of shapeKindCatalog) {
      expect(getShapeLabel(item.id).length).toBeGreaterThan(0);
      if (item.group === "stroke") {
        expect(isStrokeShape(item.id)).toBe(true);
        expect(strokeShapePaths[item.id].length).toBeGreaterThan(0);
        expect(strokeShapePaths[item.id].every(path => path.startsWith("M"))).toBe(true);
      } else {
        expect(isStrokeShape(item.id)).toBe(false);
      }
    }
    expect(Object.keys(solidShapePaths)).toEqual(["triangle", "hexagon", "star", "heart", "lightning"]);
  });

  it("lists only the filled shapes and stroke icons in the shape catalog", () => {
    expect(shapeKindCatalog.some(item => (item.group as string) === "text")).toBe(false);
  });

  it("creates a closed ten-point star path", () => {
    const path = getStarPath();
    expect((path.match(/L/g) ?? []).length).toBe(9);
    expect(path.startsWith("M ")).toBe(true);
    expect(path.endsWith("Z")).toBe(true);
  });
});
