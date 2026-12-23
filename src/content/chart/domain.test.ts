import { describe, expect, it } from "vitest";
import { getChartDomain } from "./domain";

describe("chart axis domain", () => {
  it("scales positive and negative values with readable padding", () => {
    expect(getChartDomain([10, 20], true, 0, 100)).toEqual({ min: 0, max: 22.4 });
    const negative = getChartDomain([-20, -10], true, 0, 100);
    expect(negative.min).toBeLessThan(-20);
    expect(negative.max).toBe(0);
  });

  it("respects manual axis limits", () => {
    expect(getChartDomain([4, 8], false, 0, 10)).toEqual({ min: 0, max: 10 });
  });
});
