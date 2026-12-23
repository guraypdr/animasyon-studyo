import { createAnimation } from "../createAnimation";

export const imageAnimations = [
  createAnimation("image-fade", "Yumuşak belirme", "image", "Görsel yumuşakça belirir.", p => ({ opacity: p }), "◌"),
  createAnimation("image-scale", "Ölçeklenerek belirme", "image", "Görsel merkezden büyüyerek belirir.", p => ({ opacity: p, scale: 0.85 + p * 0.15 }), "↗"),
  createAnimation("image-slide-left", "Soldan gelme", "image", "Görsel soldan sahneye gelir.", p => ({ opacity: p, translateX: -160 * (1 - p) }), "←"),
  createAnimation("image-slide-right", "Sağdan gelme", "image", "Görsel sağdan sahneye gelir.", p => ({ opacity: p, translateX: 160 * (1 - p) }), "→"),
];
