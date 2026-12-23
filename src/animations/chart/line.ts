import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

export const lineChartAnimations = [
  createAnimation("chart-line-draw", "Çizgi soldan sağa çizilsin", "chart", "Grafik çizgisi soldan sağa doğru çizilir.", p => ({ revealed: easeProgress(p) }), "／", "line"),
  createAnimation("chart-line-points", "Noktalar sırayla belirsin", "chart", "Veri noktaları sırayla görünür.", p => ({ revealed: clampProgress(p) }), "●", "line"),
];
