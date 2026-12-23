import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

export const tableAnimations = [
  createAnimation("table-fade", "Tablo yumuşakça belirsin", "table", "Tablo opaklığı artarak görünür.", p => ({ opacity: easeProgress(p) }), "▦"),
  createAnimation("table-rows", "Satırlar sırayla gelsin", "table", "Veri satırları yukarıdan aşağıya sırayla görünür.", p => ({ revealed: clampProgress(p) }), "☷"),
  createAnimation("table-columns", "Sütunlar soldan sağa gelsin", "table", "Başlıklar ve hücreler sütun sütun soldan sağa belirir.", p => ({ revealed: clampProgress(p) }), "▥"),
  createAnimation("table-cells", "Hücreler tek tek gelsin", "table", "Başlıklar ve hücreler soldan sağa, yukarıdan aşağıya tek tek belirir.", p => ({ revealed: clampProgress(p) }), "▦"),
  createAnimation("table-header-first", "Başlık önce, satırlar sonra", "table", "Tablo başlığı önce belirir, ardından satırlar sıralı gelir.", p => ({ revealed: clampProgress(p) }), "☝"),
  createAnimation("table-columns-wave", "Sütunlar dalga şeklinde", "table", "Sütunlar soldan sağa dalga şeklinde açılır.", p => ({ revealed: clampProgress(p) }), "≋"),
  createAnimation("table-center-expand", "Merkezden açılma", "table", "Tablo merkezden yatay ve dikey olarak açılır.", p => ({ opacity: easeProgress(p), scaleX: 0.15 + 0.85 * easeProgress(p), scaleY: 0.15 + 0.85 * easeProgress(p) }), "◉"),
];
