export type ChartDomain = { min: number; max: number };

export function getChartDomain(values: number[], autoScale: boolean, manualMin: number, manualMax: number): ChartDomain {
  if (!autoScale) return { min: manualMin, max: manualMax };
  const minValue = Math.min(0, ...values);
  const maxValue = Math.max(0, ...values);
  const span = Math.max(1, maxValue - minValue);
  const padding = span * 0.12;
  return {
    min: minValue < 0 ? minValue - padding : 0,
    max: maxValue > 0 ? maxValue + padding : values.some(value => value < 0) ? 0 : 1,
  };
}
