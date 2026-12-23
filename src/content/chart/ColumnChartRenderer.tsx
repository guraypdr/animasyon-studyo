import type { CSSProperties } from "react";
import type { ChartObject } from "../../schemas/project";
import { getChartDomain } from "./domain";
import { getAxisProgress, getCaptionProgress, getTitleAnimationStyle } from "./textAnimation";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function ColumnChartRenderer({ object, style, progress }: { object: ChartObject; style: CSSProperties; progress: number }) {
  const { min, max } = getChartDomain(object.data.map(item => item.value), object.autoScale, object.minValue, object.maxValue);
  const span = Math.max(1, max - min);
  const baseline = min <= 0 && max >= 0 ? 0 : min;
  const baselineY = 300 - (baseline - min) / span * 270;
  const barWidth = Math.min(64, 520 / object.data.length - 12);
  const sequence = ["chart-rise-sequence", "chart-column-wave", "chart-column-reverse", "chart-column-scan"].includes(object.animationId);
  const titleStyle = getTitleAnimationStyle(object, progress);
  return (
    <div style={{ ...style, padding: "14px 22px 4px", borderRadius: 18, background: "rgba(255,255,255,.92)", boxShadow: "0 18px 50px #25365d14", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ fontSize: 22, fontWeight: 700, padding: "0 0 12px", opacity: titleStyle.opacity, transform: titleStyle.transform, transformOrigin: "left center" }}>{object.title}</div>
      <svg viewBox="0 0 720 360" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: "100%", minHeight: 0, overflow: "hidden" }} role="img" aria-label={object.title}>
        {[0, 1, 2, 3].map(i => {
          const y = 300 - i * 75;
          const axisProgress = getAxisProgress(object, progress, i);
          return <g key={i} opacity={axisProgress}><line x1="58" x2="700" y1={y} y2={y} stroke="#e9edf4" strokeDasharray="4 7" /><text x="50" y={y + 4} textAnchor="end" fill="#8892a6" fontSize="12">{Math.round(min + span * i / 4)}</text></g>;
        })}
        {object.data.map((item, index) => {
          const step = 640 / object.data.length;
          const x = 70 + step * index + (step - barWidth) / 2;
          const valueY = 300 - ((item.value - min) / span) * 270;
          const localProgress = !sequence
            ? clamp(progress)
            : object.animationId === "chart-column-reverse"
              ? clamp(progress * object.data.length - (object.data.length - 1 - index))
              : object.animationId === "chart-column-wave"
                ? clamp(progress * (object.data.length + 1) - index * 0.55)
                : clamp(progress * object.data.length - index);
          const barHeight = Math.max(4, Math.abs(baselineY - valueY)) * localProgress;
          const barY = item.value >= baseline ? baselineY - barHeight : baselineY;
          const label = item.label.length > 10 ? `${item.label.slice(0, 9)}…` : item.label;
          const captionProgress = getCaptionProgress(object, progress, index, object.data.length);
          return <g key={item.id}>
            <text x={x + barWidth / 2} y={item.value >= baseline ? Math.max(20, barY - 10) : Math.min(344, barY + barHeight + 16)} textAnchor="middle" fill="#48536a" fontSize="13" fontWeight="700">{Math.round(item.value * localProgress)}</text>
            <rect x={x} y={barY} width={barWidth} height={barHeight} rx="8" fill={object.color} />
            <text x={x + barWidth / 2} y="329" textAnchor="middle" fill="#67738b" fontSize="12" opacity={captionProgress}>{label}</text>
          </g>;
        })}
      </svg>
    </div>
  );
}
