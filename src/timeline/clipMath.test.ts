import { describe, expect, it } from "vitest";
import { frameFromClientX, snapToTimelineFrame, updateClipTiming } from "./clipMath";

describe("timeline timing helpers", () => {
  const clip = { delay: 1, duration: 2, holdDuration: 3 };

  it("moves a clip while preserving its animation and hold durations", () => {
    expect(updateClipTiming(clip, "move", 1.25, 30)).toEqual({ delay: 2.2666666666666666, duration: 2, holdDuration: 3 });
  });

  it("resizes animation duration from the clip end without changing its hold time", () => {
    expect(updateClipTiming(clip, "end", -1, 30)).toEqual({ delay: 1, duration: 1, holdDuration: 3 });
  });

  it("moves the clip start independently from animation and hold durations", () => {
    expect(updateClipTiming(clip, "start", 0.5, 30)).toEqual({ delay: 1.5, duration: 2, holdDuration: 3 });
  });

  it("does not allow the animation to be shortened below 0.2 seconds", () => {
    expect(updateClipTiming({ ...clip, duration: 0.4 }, "end", -1, 30).duration).toBe(0.2);
  });

  it("maps ruler positions to deterministic frames", () => {
    expect(frameFromClientX(250, 50, 400, 8, 30)).toBe(120);
  });

  it("snaps timing edits to the project frame grid", () => {
    expect(snapToTimelineFrame(1.001, 30)).toBe(1);
    expect(snapToTimelineFrame(1.017, 30)).toBe(1.0333333333333334);
  });
});
