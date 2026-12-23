import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

export const chartAnimations = [
  createAnimation("chart-rise-sequence", "Sütunlar sırayla yükselsin", "chart", "Sütunlar soldan sağa sırayla yükselir.", p => ({ revealed: clampProgress(p) }), "▥", "column"),
  createAnimation("chart-rise-together", "Sütunlar birlikte yükselsin", "chart", "Bütün sütunlar aynı anda yükselir.", p => ({ revealed: easeProgress(p) }), "▥", "column"),
  createAnimation("chart-count-labels", "Değerler sayarak oluşsun", "chart", "Sütunlar yükselirken değer etiketleri sayar.", p => ({ revealed: easeProgress(p) }), "123", "column"),
  createAnimation("chart-rise-bottom", "Aşağıdan yukarı", "chart", "Sütunlar tabandan yukarı doğru büyür.", p => ({ revealed: easeProgress(p) }), "↑", "column"),
  createAnimation("chart-column-wave", "Sütunlar dalga şeklinde", "chart", "Sütunlar soldan sağa dalga şeklinde yükselir.", p => ({ revealed: clampProgress(p) }), "≋", "column"),
  createAnimation("chart-column-reverse", "Sütunlar ters sıra ile", "chart", "Sütunlar sağdan sola sırayla yükselir.", p => ({ revealed: clampProgress(p) }), "⇤", "column"),
  createAnimation("chart-column-scale", "Sütunlar büyüyerek gelsin", "chart", "Sütunlar merkeze göre büyüyerek tam yüksekliğine gelir.", p => ({ revealed: easeProgress(p), scaleY: easeProgress(p) }), "↕", "column"),
  createAnimation("chart-column-scan", "Değerler tarama ile", "chart", "Bir tarama ışığı sütun değerleri üzerinden geçer.", p => ({ revealed: clampProgress(p) }), "▥", "column"),
];
