export type PieSliceGeometry = {
  startAngle: number;
  endAngle: number;
  percent: number;
};

export function getPieSlices(values: number[]): PieSliceGeometry[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (total <= 0) return [];
  let cursor = 0;
  return values.map(value => {
    const startAngle = cursor;
    const sweep = value / total * 360;
    cursor += sweep;
    return { startAngle, endAngle: cursor, percent: value / total * 100 };
  });
}

export function getDonutSlicePath(cx: number, cy: number, outerRadius: number, innerRadius: number, startAngle: number, endAngle: number) {
  const sweep = Math.min(359.99, Math.max(0, endAngle - startAngle));
  if (sweep <= 0.01) return "";
  const end = startAngle + sweep;
  const point = (radius: number, angle: number) => {
    const radians = (angle - 90) * Math.PI / 180;
    return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
  };
  const outerStart = point(outerRadius, startAngle);
  const outerEnd = point(outerRadius, end);
  const innerEnd = point(innerRadius, end);
  const innerStart = point(innerRadius, startAngle);
  const largeArc = sweep > 180 ? 1 : 0;
  return [
    `M ${outerStart.x.toFixed(2)} ${outerStart.y.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x.toFixed(2)} ${outerEnd.y.toFixed(2)}`,
    `L ${innerEnd.x.toFixed(2)} ${innerEnd.y.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x.toFixed(2)} ${innerStart.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}
