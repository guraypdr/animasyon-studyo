import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

export const pieChartAnimations = [
  createAnimation("chart-pie-sweep", "Dilimler sırayla açılsın", "chart", "Pasta dilimleri saat yönünde tek tek açılır.", p => ({ revealed: clampProgress(p) }), "◔", "pie"),
  createAnimation("chart-pie-grow", "Dilimler birlikte tamamlansın", "chart", "Bütün dilimler aynı anda saat yönünde tamamlanır.", p => ({ revealed: easeProgress(p) }), "◕", "pie"),
];
