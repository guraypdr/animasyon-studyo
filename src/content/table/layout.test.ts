import { describe, expect, it } from "vitest";
import { addColumnWidths, getColumnAlignments, getColumnWidths, getFittedTableFontSize, removeColumnWidths, resizeColumnWidths } from "./layout";

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

describe("table column layout", () => {
  it("reduces table font size for dense, short-height tables", () => {
    expect(getFittedTableFontSize(16, 300, 3, 10)).toBeLessThanOrEqual(16);
    expect(getFittedTableFontSize(48, 140, 12, 30)).toBeLessThanOrEqual(12);
    expect(getFittedTableFontSize(48, 140, 12, 30)).toBeGreaterThanOrEqual(8);
  });
  it("falls back to equal widths and left alignment for older tables", () => {
    expect(getColumnWidths([], 3)).toEqual([100 / 3, 100 / 3, 100 / 3]);
    expect(getColumnAlignments([], 3)).toEqual(["left", "left", "left"]);
  });

  it("resizes a column while keeping the total at 100 percent", () => {
    const resized = resizeColumnWidths([], 2, 0, 30);
    expect(resized[0]).toBeCloseTo(30);
    expect(resized[1]).toBeCloseTo(70);
    expect(sum(resized)).toBeCloseTo(100);
  });

  it("respects the minimum column width when resizing", () => {
    const resized = resizeColumnWidths([30, 60, 10], 3, 0, 95);
    expect(resized[0]).toBeCloseTo(80);
    expect(resized.every(width => width >= 10 - 1e-9)).toBe(true);
    expect(sum(resized)).toBeCloseTo(100);
    const shrunk = resizeColumnWidths([30, 60, 10], 3, 0, 1);
    expect(shrunk[0]).toBeCloseTo(10);
    expect(sum(shrunk)).toBeCloseTo(100);
  });

  it("distributes widths when adding and removing columns", () => {
    expect(addColumnWidths([], 2)).toEqual([]);
    const added = addColumnWidths([50, 50], 2);
    expect(added).toHaveLength(3);
    expect(sum(added)).toBeCloseTo(100);
    const removed = removeColumnWidths([20, 30, 50], 3, 2);
    expect(removed.map(width => Math.round(width))).toEqual([40, 60]);
    expect(removeColumnWidths([], 3, 0)).toEqual([]);
  });
});
