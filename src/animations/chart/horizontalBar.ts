import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

export const horizontalBarAnimations = [
  createAnimation("chart-hbar-sequence", "Çubuklar sırayla uzasın", "chart", "Yatay çubuklar yukarıdan aşağıya sırayla uzar.", p => ({ revealed: clampProgress(p) }), "▬", "horizontal-bar"),
  createAnimation("chart-hbar-together", "Çubuklar birlikte uzasın", "chart", "Bütün yatay çubuklar aynı anda uzar.", p => ({ revealed: easeProgress(p) }), "▬", "horizontal-bar"),
];
