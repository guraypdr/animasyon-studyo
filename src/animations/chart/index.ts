import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

export const chartAnimations = [
  createAnimation("chart-rise-sequence", "Sütunlar sırayla yükselsin", "chart", "Sütunlar soldan sağa sırayla yükselir.", p => ({ revealed: clampProgress(p) }), "▥", "column"),
  createAnimation("chart-rise-together", "Sütunlar birlikte yükselsin", "chart", "Bütün sütunlar aynı anda yükselir.", p => ({ revealed: easeProgress(p) }), "▥", "column"),
  createAnimation("chart-count-labels", "Değerler sayarak oluşsun", "chart", "Sütunlar yükselirken değer etiketleri sayar.", p => ({ revealed: easeProgress(p) }), "123", "column"),
  createAnimation("chart-rise-bottom", "Aşağıdan yukarı", "chart", "Sütunlar tabandan yukarı doğru büyür.", p => ({ revealed: easeProgress(p) }), "↑", "column"),
];
