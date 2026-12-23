import type { CSSProperties } from "react";
import type { AnimationVisual } from "../../animations/types";
import { easeProgress } from "../../animations/createAnimation";
import type { ChartObject } from "../../schemas/project";
import { getChartDomain } from "./domain";
import { getAxisProgress, getCaptionProgress, getTitleAnimationStyle } from "./textAnimation";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function AreaChartRenderer({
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
  const zeroY = bottom - (0 - min) / span * (bottom - top);
  const baselineY = Math.max(top, Math.min(bottom, zeroY));
  const points = object.data.map((item, index) => ({
    ...item,
    x: left + (right - left) * index / (object.data.length - 1),
    y: bottom - (item.value - min) / span * (bottom - top),
  }));
  const linePath = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1]!.x} ${baselineY} L ${points[0]!.x} ${baselineY} Z`;
  const safeId = object.id.replace(/[^a-zA-Z0-9_-]/g, "");
  const gradientId = `area-gradient-${safeId}`;
  const clipId = `area-clip-${safeId}`;
  const twoStage = object.animationId === "chart-area-line";
  const lineProgress = twoStage ? easeProgress(clamp(progress / 0.6)) : (visual.revealed ?? progress);
  const fillProgress = twoStage ? easeProgress(clamp((progress - 0.4) / 0.6)) : (visual.revealed ?? progress);
  const fullHeight = Math.max(0, baselineY - top);
  const clipHeight = fullHeight * fillProgress;
  const titleStyle = getTitleAnimationStyle(object, progress);

  return (
    <div style={{ ...style, padding: "14px 22px 4px", borderRadius: 18, background: "rgba(255,255,255,.94)", boxShadow: "0 18px 50px #25365d14", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ fontSize: 22, fontWeight: 700, padding: "0 0 8px", color: "#17233d", opacity: titleStyle.opacity, transform: titleStyle.transform, transformOrigin: "left center" }}>{object.title}</div>
      <svg viewBox="0 0 720 360" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: "100%", minHeight: 0, overflow: "hidden" }} role="img" aria-label={`${object.title}, alan grafiği`}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={object.color} stopOpacity="0.46" />
            <stop offset="100%" stopColor={object.color} stopOpacity="0.05" />
          </linearGradient>
          <clipPath id={clipId}>
            <rect x="0" y={baselineY - clipHeight} width="720" height={Math.max(0, clipHeight * 2)} />
          </clipPath>
        </defs>
        {[0, 1, 2, 3, 4].map(index => {
          const y = bottom - index * (bottom - top) / 4;
          const value = min + span * index / 4;
          const axisProgress = getAxisProgress(object, progress, index);
          return <g key={index} opacity={axisProgress}>
            <line x1="62" x2="708" y1={y} y2={y} stroke="#e9edf4" strokeDasharray="4 7" />
            <text x="54" y={y + 4} textAnchor="end" fill="#8892a6" fontSize="12">{value.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}</text>
          </g>;
        })}
        <g clipPath={`url(#${clipId})`}>
          <path d={areaPath} fill={`url(#${gradientId})`} />
          {!twoStage && <path d={linePath} fill="none" stroke={object.color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
        {twoStage && <path
          d={linePath}
          fill="none"
          stroke={object.color}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="1000"
          strokeDasharray="1000"
          strokeDashoffset={1000 * (1 - lineProgress)}
        />}
        {points.map((point, index) => {
          const pointProgress = twoStage
            ? clamp((lineProgress * points.length - index) * 2)
            : clamp((clipHeight - Math.abs(baselineY - point.y)) / 22 + 0.35);
          const label = point.label.length > 10 ? `${point.label.slice(0, 9)}…` : point.label;
          const captionProgress = getCaptionProgress(object, progress, index, points.length);
          return <g key={point.id} opacity={pointProgress}>
            <circle cx={point.x} cy={point.y} r="8" fill="#fff" stroke={object.color} strokeWidth="4" />
            <text x={point.x} y={Math.max(20, point.y - 14)} textAnchor="middle" fill="#48536a" fontSize="13" fontWeight="700">{Math.round(point.value)}</text>
            <text x={point.x} y="329" textAnchor="middle" fill="#67738b" fontSize="12" opacity={captionProgress}>{label}</text>
          </g>;
        })}
      </svg>
    </div>
  );
}
