import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

export const areaChartAnimations = [
  createAnimation("chart-area-grow", "Alan alttan dolup yükselsin", "chart", "Çizgi ve altındaki dolgu tabandan yukarı doğru birlikte açılır.", p => ({ revealed: easeProgress(p) }), "▰", "area"),
  createAnimation("chart-area-line", "Önce çizgi, sonra dolgu", "chart", "Çizgi soldan sağa çizilir, ardından altındaki alan dolar.", p => ({ revealed: clampProgress(p) }), "◪", "area"),
  createAnimation("chart-area-sweep", "Alan soldan sağa tarama", "chart", "Alan soldan sağa taranarak tamamen görünür.", p => ({ revealed: easeProgress(p), clip: `inset(0 ${100 - easeProgress(p) * 100}% 0 0)` }), "▰", "area"),
  createAnimation("chart-area-pulse", "Alan dalga ile dolsun", "chart", "Alan nokta dalgası eşliğinde dolar.", p => ({ revealed: easeProgress(p) }), "≋", "area"),
];
