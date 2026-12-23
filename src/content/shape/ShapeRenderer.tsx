import type { CSSProperties } from "react";
import type { AnimationVisual } from "../../animations/types";
import type { ShapeObject } from "../../schemas/project";
import { getShapeLabel, isStrokeShape, type SolidShapeKind } from "./catalog";
import { solidShapePaths, strokeShapePaths } from "./geometry";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

function FilledShape({ kind, color }: { kind: SolidShapeKind; color: string }) {
  if (kind === "circle") return <circle cx="100" cy="100" r="86" fill={color} />;
  if (kind === "rounded-rectangle") return <rect x="22" y="38" width="156" height="124" rx="26" fill={color} />;
  return <path d={solidShapePaths[kind]} fill={color} strokeLinejoin="round" />;
}

function DrawOutlineShape({ kind, color, progress }: { kind: SolidShapeKind; color: string; progress: number }) {
  const outlineProgress = clamp(progress);
  if (kind === "circle") {
    return (
      <>
        <circle cx="100" cy="100" r="86" fill={outlineProgress > 0.72 ? color : "none"} opacity={outlineProgress > 0.72 ? clamp((outlineProgress - 0.72) / 0.28) : 0} />
        <circle cx="100" cy="100" r="86" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 * (1 - clamp(outlineProgress / 0.72))} />
      </>
    );
  }
  if (kind === "rounded-rectangle") {
    return (
      <>
        <rect x="22" y="38" width="156" height="124" rx="26" fill={outlineProgress > 0.72 ? color : "none"} opacity={outlineProgress > 0.72 ? clamp((outlineProgress - 0.72) / 0.28) : 0} />
        <rect x="22" y="38" width="156" height="124" rx="26" fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 * (1 - clamp(outlineProgress / 0.72))} />
      </>
    );
  }
  return (
    <>
      <path d={solidShapePaths[kind]} fill={outlineProgress > 0.72 ? color : "none"} opacity={outlineProgress > 0.72 ? clamp((outlineProgress - 0.72) / 0.28) : 0} />
      <path d={solidShapePaths[kind]} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" pathLength="100" strokeDasharray="100" strokeDashoffset={100 * (1 - clamp(outlineProgress / 0.72))} />
    </>
  );
}

export function ShapeRenderer({
  object,
  style,
  progress,
  visual,
}: {
  object: ShapeObject;
  style: CSSProperties;
  progress: number;
  visual: AnimationVisual;
}) {
  const label = getShapeLabel(object.shapeKind);
  const drawing = object.animationId === "shape-draw";
  const outlineDrawing = object.animationId === "shape-draw-outline";
  const circleDrawing = object.animationId === "shape-circle-draw";
  const squareDrawing = object.animationId === "shape-square-draw";
  const drawProgress = visual.revealed ?? progress;
  const outlineShape = !isStrokeShape(object.shapeKind) && object.fillMode === "outline";
  const safeId = object.id.replace(/[^a-zA-Z0-9_-]/g, "");
  const svgStyle: CSSProperties = { width: "100%", height: "100%", display: "block", overflow: "hidden" };

  if (isStrokeShape(object.shapeKind)) {
    const paths = strokeShapePaths[object.shapeKind];
    return (
      <div style={{ ...style, display: "flex" }}>
        <svg viewBox="0 0 200 200" preserveAspectRatio="none" style={svgStyle} role="img" aria-label={label}>
          {paths.map((path, index) => {
            const pathProgress = drawing ? clamp(drawProgress * paths.length - index) : 1;
            return <path
              key={`${object.id}-${index}`}
              d={path}
              fill="none"
              stroke={object.color}
              strokeWidth={object.strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={drawing ? 1 : undefined}
              pathLength={drawing ? 100 : undefined}
              strokeDasharray={drawing ? "100" : undefined}
              strokeDashoffset={drawing ? 100 * (1 - pathProgress) : undefined}
            />;
          })}
        </svg>
      </div>
    );
  }

  const clipId = `shape-clip-${safeId}`;
  const clipProgress = clamp(drawProgress);
  return (
    <div style={{ ...style, display: "flex" }}>
      <svg viewBox="0 0 200 200" preserveAspectRatio="none" style={svgStyle} role="img" aria-label={label}>
        {outlineShape ? (
          object.shapeKind === "circle"
            ? <circle cx="100" cy="100" r="86" fill="none" stroke={object.color} strokeWidth={object.strokeWidth} pathLength="100" strokeDasharray={circleDrawing || outlineDrawing ? "100" : undefined} strokeDashoffset={circleDrawing || outlineDrawing ? 100 * (1 - drawProgress) : undefined} strokeLinecap="round" />
            : object.shapeKind === "rounded-rectangle"
              ? <rect x="22" y="38" width="156" height="124" rx="26" fill="none" stroke={object.color} strokeWidth={object.strokeWidth} pathLength="100" strokeDasharray={squareDrawing || outlineDrawing ? "100" : undefined} strokeDashoffset={squareDrawing || outlineDrawing ? 100 * (1 - drawProgress) : undefined} strokeLinecap="round" />
              : <path d={solidShapePaths[object.shapeKind]} fill="none" stroke={object.color} strokeWidth={object.strokeWidth} strokeLinejoin="round" strokeLinecap="round" pathLength="100" strokeDasharray={drawing || outlineDrawing ? "100" : undefined} strokeDashoffset={drawing || outlineDrawing ? 100 * (1 - drawProgress) : undefined} />
        ) : circleDrawing || squareDrawing || outlineDrawing ? (
          <DrawOutlineShape kind={object.shapeKind} color={object.color} progress={drawProgress} />
        ) : drawing ? <>
          <defs>
            <clipPath id={clipId}>
              <rect x="0" y="0" width={200 * clipProgress} height="200" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            <FilledShape kind={object.shapeKind} color={object.color} />
          </g>
        </> : <FilledShape kind={object.shapeKind} color={object.color} />}
      </svg>
    </div>
  );
}
