import { describe, expect, it } from "vitest";
import { getChartDomain } from "./domain";
import { getContrastText, getPieColors } from "./palette";
import { getDonutSlicePath, getPieSlices } from "./pie";

describe("pie chart geometry", () => {
  it("distributes slices proportionally around the circle", () => {
    const slices = getPieSlices([30, 50, 20]);
    expect(slices).toHaveLength(3);
    expect(slices[0]).toEqual({ startAngle: 0, endAngle: 108, percent: 30 });
    expect(slices[2]!.endAngle).toBeCloseTo(360);
    expect(slices.reduce((sum, slice) => sum + slice.percent, 0)).toBeCloseTo(100);
  });

  it("produces a closed donut path and skips empty slices", () => {
    const path = getDonutSlicePath(100, 100, 80, 40, 0, 120);
    expect(path.startsWith("M ")).toBe(true);
    expect(path.endsWith("Z")).toBe(true);
    expect(getDonutSlicePath(100, 100, 80, 40, 0, 0)).toBe("");
  });

  it("builds distinct slice colors and readable header contrast", () => {
    const colors = getPieColors("#5578f6", 6);
    expect(new Set(colors).size).toBe(6);
    expect(colors.every(color => /^#[0-9a-f]{6}$/.test(color))).toBe(true);
    expect(getContrastText("#ffffff")).toBe("#17233d");
    expect(getContrastText("#203070")).toBe("#ffffff");
  });

  it("offers a shared axis domain for cartesian charts", () => {
    expect(getChartDomain([10, 20], true, 0, 100).max).toBeCloseTo(22.4);
  });
});
