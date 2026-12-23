import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

export const areaChartAnimations = [
  createAnimation("chart-area-grow", "Alan alttan dolup yükselsin", "chart", "Çizgi ve altındaki dolgu tabandan yukarı doğru birlikte açılır.", p => ({ revealed: easeProgress(p) }), "▰", "area"),
  createAnimation("chart-area-line", "Önce çizgi, sonra dolgu", "chart", "Çizgi soldan sağa çizilir, ardından altındaki alan dolar.", p => ({ revealed: clampProgress(p) }), "◪", "area"),
];
