import type { CSSProperties } from "react";
import type { AnimationVisual } from "../../animations/types";
import type { ChartObject } from "../../schemas/project";
import { getChartDomain } from "./domain";
import { getAxisProgress, getCaptionProgress, getTitleAnimationStyle } from "./textAnimation";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function HorizontalBarChartRenderer({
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
  const axisLeft = 170;
  const right = 664;
  const top = 34;
  const bottom = 342;
  const baseline = min <= 0 && max >= 0 ? 0 : min;
  const baselineX = axisLeft + (baseline - min) / span * (right - axisLeft);
  const step = (bottom - top) / object.data.length;
  const barHeight = Math.min(28, step * 0.62);
  const sequence = ["chart-hbar-sequence", "chart-hbar-reverse", "chart-hbar-wave"].includes(object.animationId);
  const revealed = visual.revealed ?? progress;
  const titleStyle = getTitleAnimationStyle(object, progress);

  return (
    <div style={{ ...style, padding: "14px 22px 4px", borderRadius: 18, background: "rgba(255,255,255,.94)", boxShadow: "0 18px 50px #25365d14", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ fontSize: 22, fontWeight: 700, padding: "0 0 8px", color: "#17233d", opacity: titleStyle.opacity, transform: titleStyle.transform, transformOrigin: "left center" }}>{object.title}</div>
      <svg viewBox="0 0 720 360" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: "100%", minHeight: 0, overflow: "hidden" }} role="img" aria-label={`${object.title}, yatay çubuk grafiği`}>
        {[0, 1, 2, 3, 4].map(index => {
          const x = axisLeft + (right - axisLeft) * index / 4;
          const value = min + span * index / 4;
          const axisProgress = getAxisProgress(object, progress, index);
          return <g key={index} opacity={axisProgress}>
            <line x1={x} x2={x} y1={top - 4} y2={bottom + 2} stroke="#e9edf4" strokeDasharray="4 7" />
            <text x={x} y="18" textAnchor={index === 0 ? "start" : index === 4 ? "end" : "middle"} fill="#8892a6" fontSize="12">{value.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}</text>
          </g>;
        })}
        {object.data.map((item, index) => {
          const centerY = top + step * (index + 0.5);
          const localProgress = !sequence
            ? clamp(revealed)
            : object.animationId === "chart-hbar-reverse"
              ? clamp(revealed * object.data.length - (object.data.length - 1 - index))
              : object.animationId === "chart-hbar-wave"
                ? clamp(revealed * (object.data.length + 1) - index * 0.55)
                : clamp(revealed * object.data.length - index);
          const valueX = axisLeft + (item.value - min) / span * (right - axisLeft);
          const barWidth = Math.max(4, Math.abs(valueX - baselineX)) * localProgress;
          const positive = item.value >= baseline;
          const barX = positive ? baselineX : baselineX - barWidth;
          const valueText = Math.round(item.value * localProgress).toLocaleString("tr-TR");
          const inside = barWidth > 54;
          const labelX = positive
            ? (inside ? barX + barWidth - 9 : Math.min(704, barX + barWidth + 8))
            : (inside ? barX + 9 : Math.max(18, barX - 8));
          const labelAnchor = positive ? (inside ? "end" : "start") : (inside ? "start" : "end");
          const label = item.label.length > 18 ? `${item.label.slice(0, 17)}…` : item.label;
          const captionProgress = getCaptionProgress(object, progress, index, object.data.length);
          return <g key={item.id}>
            <text x={axisLeft - 12} y={centerY + 4} textAnchor="end" fill="#48536a" fontSize="12.5" fontWeight="600" opacity={captionProgress}>{label}</text>
            <rect x={barX} y={centerY - barHeight / 2} width={barWidth} height={barHeight} rx="7" fill={object.color} />
            <text x={labelX} y={centerY + 4.5} textAnchor={labelAnchor} fill={inside ? "#ffffff" : "#48536a"} fontSize="13" fontWeight="700" opacity={localProgress}>{valueText}</text>
          </g>;
        })}
      </svg>
    </div>
  );
}
