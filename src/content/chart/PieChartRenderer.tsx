import type { CSSProperties } from "react";
import type { AnimationVisual } from "../../animations/types";
import type { ChartObject } from "../../schemas/project";
import { getPieColors } from "./palette";
import { getDonutSlicePath, getPieSlices } from "./pie";
import { getCaptionProgress, getTitleAnimationStyle } from "./textAnimation";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function PieChartRenderer({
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
  const slices = getPieSlices(object.data.map(item => item.value));
  const colors = getPieColors(object.color, object.data.length);
  const total = object.data.reduce((sum, item) => sum + item.value, 0);
  const sweep = object.animationId === "chart-pie-sweep";
  const revealed = visual.revealed ?? progress;
  const visibleAngle = 360 * revealed;
  const centerX = 172;
  const centerY = 180;
  const outerRadius = 126;
  const innerRadius = 62;
  const legendX = 356;
  const legendRight = 708;
  const rowHeight = Math.min(27, 318 / Math.max(1, object.data.length));
  const legendTop = centerY - rowHeight * object.data.length / 2 + rowHeight / 2;
  const legendFont = object.data.length > 8 ? 11 : 12.5;
  const centerProgress = clamp(visibleAngle / 90);
  const titleStyle = getTitleAnimationStyle(object, progress);

  return (
    <div style={{ ...style, padding: "14px 22px 4px", borderRadius: 18, background: "rgba(255,255,255,.94)", boxShadow: "0 18px 50px #25365d14", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ fontSize: 22, fontWeight: 700, padding: "0 0 8px", color: "#17233d", opacity: titleStyle.opacity, transform: titleStyle.transform, transformOrigin: "left center" }}>{object.title}</div>
      <svg viewBox="0 0 720 360" preserveAspectRatio="xMidYMid meet" style={{ width: "100%", height: "100%", minHeight: 0, overflow: "hidden" }} role="img" aria-label={`${object.title}, pasta grafiği`}>
        {slices.map((slice, index) => {
          const angleProgress = sweep
            ? clamp(revealed * slices.length - index)
            : clamp((visibleAngle - slice.startAngle) / Math.max(0.5, slice.endAngle - slice.startAngle));
          const startAngle = slice.startAngle;
          const endAngle = sweep
            ? slice.startAngle + (slice.endAngle - slice.startAngle) * angleProgress
            : slice.startAngle + Math.max(0, Math.min(slice.endAngle, visibleAngle) - slice.startAngle);
          const path = getDonutSlicePath(centerX, centerY, outerRadius, innerRadius, startAngle, endAngle);
          const middle = (startAngle + endAngle) / 2;
          const middleRadians = (middle - 90) * Math.PI / 180;
          const labelRadius = (outerRadius + innerRadius) / 2;
          const percent = slice.percent >= 10 ? Math.round(slice.percent) : Number(slice.percent.toFixed(1));
          return <g key={`slice-${object.data[index]!.id}`}>
            {path && <path d={path} fill={colors[index]} stroke="#ffffff" strokeWidth="2" strokeLinejoin="round" />}
            {slice.percent >= 7 && angleProgress > 0.85 && <text
              x={centerX + labelRadius * Math.cos(middleRadians)}
              y={centerY + labelRadius * Math.sin(middleRadians) + 4}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="12"
              fontWeight="750"
              opacity={clamp((angleProgress - 0.85) / 0.15)}
            >%{percent}</text>}
          </g>;
        })}
        <text x={centerX} y={centerY - 4} textAnchor="middle" fill="#8a94a6" fontSize="11" fontWeight="600" opacity={centerProgress}>Toplam</text>
        <text x={centerX} y={centerY + 20} textAnchor="middle" fill="#17233d" fontSize="22" fontWeight="750" opacity={centerProgress}>{total.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}</text>
        {slices.map((slice, index) => {
          const centerYRow = legendTop + rowHeight * index;
          const angleProgress = sweep
            ? clamp(revealed * slices.length - index)
            : clamp((visibleAngle - slice.startAngle) / Math.max(0.5, slice.endAngle - slice.startAngle));
          const label = object.data[index]!.label;
          const shortLabel = label.length > 20 ? `${label.slice(0, 19)}…` : label;
          const percentText = `%${slice.percent >= 10 ? Math.round(slice.percent) : slice.percent.toFixed(1)}`;
          const captionProgress = getCaptionProgress(object, progress, index, slices.length);
          return <g key={`legend-${object.data[index]!.id}`} opacity={Math.min(angleProgress, captionProgress)}>
            <rect x={legendX} y={centerYRow - 6} width="12" height="12" rx="3" fill={colors[index]} />
            <text x={legendX + 20} y={centerYRow + 4} fill="#48536a" fontSize={legendFont} fontWeight="600">{shortLabel}</text>
            <text x={legendRight} y={centerYRow + 4} textAnchor="end" fill="#33405a" fontSize={legendFont} fontWeight="700">{percentText}</text>
          </g>;
        })}
      </svg>
    </div>
  );
}
