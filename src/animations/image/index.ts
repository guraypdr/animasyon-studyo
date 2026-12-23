import { createAnimation } from "../createAnimation";
import { easeProgress, clampProgress } from "../createAnimation";

export const imageAnimations = [
  createAnimation("image-fade", "Yumuşak belirme", "image", "Görsel yumuşakça belirir.", p => ({ opacity: p }), "◌"),
  createAnimation("image-scale", "Ölçeklenerek belirme", "image", "Görsel merkezden büyüyerek belirir.", p => ({ opacity: p, scale: 0.85 + p * 0.15 }), "↗"),
  createAnimation("image-slide-left", "Soldan gelme", "image", "Görsel soldan sahneye gelir.", p => ({ opacity: p, translateX: -160 * (1 - p) }), "←"),
  createAnimation("image-slide-right", "Sağdan gelme", "image", "Görsel sağdan sahneye gelir.", p => ({ opacity: p, translateX: 160 * (1 - p) }), "→"),
  createAnimation("image-blur-clear", "Blur’dan netleşme", "image", "Görsel bulanıktan net görünümüne geçer.", p => ({ opacity: easeProgress(p), blur: 18 * (1 - easeProgress(p)), scale: 0.94 + 0.06 * easeProgress(p) }), "◎"),
  createAnimation("image-mask-left", "Soldan maske açılma", "image", "Görsel soldan sağa açılan bir maskeyle görünür.", p => ({ opacity: 1, clip: `inset(0 ${100 - easeProgress(p) * 100}% 0 0)` }), "▰"),
  createAnimation("image-mask-right", "Sağdan maske açılma", "image", "Görsel sağdan sola açılan bir maskeyle görünür.", p => ({ opacity: 1, clip: `inset(0 0 0 ${100 - easeProgress(p) * 100}%)` }), "▰"),
  createAnimation("image-center-open", "Merkezden açılma", "image", "Görsel yatay ve dikey olarak merkezden açılır.", p => ({ opacity: easeProgress(p), scaleX: 0.08 + 0.92 * easeProgress(p), scaleY: 0.08 + 0.92 * easeProgress(p) }), "◉"),
  createAnimation("image-3d-turn", "3D döndürme", "image", "Görsel hafif üç boyutlu dönüşle sahneye gelir.", p => ({ opacity: easeProgress(p), rotation: -18 * (1 - easeProgress(p)), scale: 0.86 + 0.14 * easeProgress(p) }), "↻"),
  createAnimation("image-tilt", "Hafif tilt hareketi", "image", "Görsel hafif yana eğilerek yerine oturur.", p => ({ opacity: clampProgress(p * 4), rotation: 10 * (1 - easeProgress(p)), translateY: 24 * (1 - easeProgress(p)) }), "⌁"),
];
