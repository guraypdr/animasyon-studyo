import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

export const tableAnimations = [
  createAnimation("table-fade", "Tablo yumuşakça belirsin", "table", "Tablo opaklığı artarak görünür.", p => ({ opacity: easeProgress(p) }), "▦"),
  createAnimation("table-rows", "Satırlar sırayla gelsin", "table", "Veri satırları yukarıdan aşağıya sırayla görünür.", p => ({ revealed: clampProgress(p) }), "☷"),
  createAnimation("table-columns", "Sütunlar soldan sağa gelsin", "table", "Başlıklar ve hücreler sütun sütun soldan sağa belirir.", p => ({ revealed: clampProgress(p) }), "▥"),
];
