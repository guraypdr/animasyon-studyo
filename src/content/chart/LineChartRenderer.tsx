import type { CSSProperties } from "react";
import type { AnimationVisual } from "../../animations/types";
import type { ChartObject } from "../../schemas/project";
import { getChartDomain } from "./domain";
import { getAxisProgress, getCaptionProgress, getTitleAnimationStyle } from "./textAnimation";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function LineChartRenderer({
  object,
  style,
  progress,
  visual,
}: {
  object: ChartObject;
  style: CSSProperties;
  progress: number;
  visual: AnimationVisual;
}) {
  const { min, max } = getChartDomain(object.data.map(item => item.value), object.autoScale, object.minValue, object.maxValue);
  const span = Math.max(1, max - min);
  const left = 74;
  const right = 700;
  const top = 36;
  const bottom = 296;
  const points = object.data.map((item, index) => ({
    ...item,
    x: left + (right - left) * index / (object.data.length - 1),
    y: bottom - (item.value - min) / span * (bottom - top),
  }));
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const lineDraw = object.animationId === "chart-line-draw";
  const lineProgress = visual.revealed ?? progress;
  const titleStyle = getTitleAnimationStyle(object, progress);

  return (
    <div style={{ ...style, padding: "14px 22px 4px", borderRadius: 18, background: "rgba(255,255,255,.94)", boxShadow: "0 18px 50px #25365d14", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ fontSize: 22, fontWeight: 700, padding: "0 0 8px", color: "#17233d", opacity: titleStyle.opacity, transform: titleStyle.transform, transformOrigin: "left center" }}>{object.title}</div>
      <svg viewBox="0 0 720 360" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: "100%", minHeight: 0, overflow: "hidden" }} role="img" aria-label={`${object.title}, çizgi grafiği`}>
        {[0, 1, 2, 3, 4].map(index => {
          const y = bottom - index * (bottom - top) / 4;
          const value = min + span * index / 4;
          const axisProgress = getAxisProgress(object, progress, index);
          return <g key={index} opacity={axisProgress}>
            <line x1="62" x2="708" y1={y} y2={y} stroke="#e9edf4" strokeDasharray="4 7" />
            <text x="54" y={y + 4} textAnchor="end" fill="#8892a6" fontSize="12">{value.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}</text>
          </g>;
        })}
        <path
          d={path}
          fill="none"
          stroke={object.color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="1000"
          strokeDasharray={lineDraw ? "1000" : undefined}
          strokeDashoffset={lineDraw ? 1000 * (1 - lineProgress) : undefined}
          opacity={lineDraw ? 1 : 0.32}
        />
        {points.map((point, index) => {
          const lineDraw = object.animationId === "chart-line-draw";
          const pointProgress = lineDraw
            ? clamp(lineProgress * points.length - index)
            : object.animationId === "chart-line-points-reverse"
              ? clamp(progress * points.length - (points.length - 1 - index))
            : clamp(progress * points.length - index);
          const shownValue = object.animationId === "chart-line-points" ? Math.round(point.value * pointProgress) : Math.round(point.value);
          const label = point.label.length > 10 ? `${point.label.slice(0, 9)}…` : point.label;
          const captionProgress = getCaptionProgress(object, progress, index, points.length);
          return <g key={point.id} opacity={pointProgress}>
            <circle cx={point.x} cy={point.y} r="9" fill="#fff" stroke={object.color} strokeWidth="4" />
            <text x={point.x} y={Math.max(20, point.y - 15)} textAnchor="middle" fill="#48536a" fontSize="13" fontWeight="700">{shownValue}</text>
            <text x={point.x} y="329" textAnchor="middle" fill="#67738b" fontSize="12" opacity={captionProgress}>{label}</text>
          </g>;
        })}
      </svg>
    </div>
  );
}
