export type ClipTiming = {
  delay: number;
  duration: number;
  holdDuration: number;
};

export type ClipEdge = "move" | "start" | "end";
export type ClipPart = "entry" | "exit";

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const snapToFrame = (seconds: number, fps: number) => Math.round(seconds * fps) / fps;

export function updateClipTiming(initial: ClipTiming, edge: ClipEdge, deltaSeconds: number, fps: number): Pick<ClipTiming, "delay" | "duration" | "holdDuration"> {
  const delta = snapToFrame(deltaSeconds, fps);

  if (edge === "move") {
    return {
      delay: clamp(snapToFrame(initial.delay + delta, fps), 0, 30),
      duration: initial.duration,
      holdDuration: initial.holdDuration,
    };
  }

  if (edge === "start") {
    return {
      delay: clamp(snapToFrame(initial.delay + delta, fps), 0, 30),
      duration: initial.duration,
      holdDuration: initial.holdDuration,
    };
  }

  const duration = clamp(snapToFrame(initial.duration + delta, fps), 0.2, 30);
  return {
    delay: initial.delay,
    duration,
    holdDuration: initial.holdDuration,
  };
}

export function frameFromClientX(clientX: number, left: number, width: number, durationSeconds: number, fps: number) {
  const progress = clamp((clientX - left) / Math.max(1, width), 0, 1);
  return Math.round(progress * durationSeconds * fps);
}

export function snapToTimelineFrame(seconds: number, fps: number) {
  return snapToFrame(seconds, fps);
}
