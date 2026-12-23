import { createAnimation, clampProgress, easeProgress } from "../createAnimation";

const easeOutCubic = (value: number) => 1 - Math.pow(1 - clampProgress(value), 3);
const easeOutBack = (value: number) => {
  const progress = clampProgress(value);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(progress - 1, 3) + c1 * Math.pow(progress - 1, 2);
};

export const shapeAnimations = [
  createAnimation("shape-box-open", "Küçük kutudan açılarak belirsin", "shape", "Kutu önce dar ve boş olarak görünür, ardından yalnızca sağa ve sola doğru tam genişliğine açılır.", p => {
    const progress = clampProgress(p);
    const appear = easeOutCubic(progress / 0.2);
    const open = easeOutCubic((progress - 0.28) / 0.72);
    return {
      opacity: clampProgress(progress / 0.12),
      scaleX: progress < 0.28 ? 0.12 + 0.08 * appear : 0.2 + 0.8 * open,
    };
  }, "▣"),
  createAnimation("shape-fade-scale", "Yumuşakça büyüyerek belirsin", "shape", "Şekil hafifçe büyüyerek ve görünürlüğü artarak belirir.", p => {
    const eased = easeProgress(p);
    return { opacity: eased, scale: 0.55 + 0.45 * eased };
  }, "✦"),
  createAnimation("shape-pop", "Yaylanarak belirsin", "shape", "Şekil küçükten başlayıp hafifçe taşarak yerine oturur.", p => ({
    opacity: clampProgress(p * 5),
    scale: 0.3 + 0.7 * easeOutBack(p),
  }), "✧"),
  createAnimation("shape-draw", "Çizilerek veya açılarak belirsin", "shape", "Çizgi tabanlı şekiller çizilerek, dolgulu şekiller soldan sağa açılarak görünür.", p => ({ revealed: clampProgress(p) }), "✎"),
  createAnimation("shape-spin", "Dönerek belirsin", "shape", "Şekil sola dönmüş hâlden başlayıp yerine gelir.", p => {
    const eased = easeOutCubic(p);
    return { opacity: clampProgress(p * 4), rotation: -140 * (1 - eased), scale: 0.7 + 0.3 * eased };
  }, "↻"),
  createAnimation("shape-slide", "Soldan kayarak girsin", "shape", "Şekil soldan sağa kayarak belirir.", p => {
    const eased = easeOutCubic(p);
    return { opacity: clampProgress(p * 3), translateX: -220 * (1 - eased) };
  }, "→"),
  createAnimation("shape-pulse", "Nabız gibi büyüsün", "shape", "Şekil belirdikten sonra bir kez büyüyüp eski boyutuna döner.", p => ({
    opacity: clampProgress(p * 5),
    scale: 1 + 0.16 * Math.sin(clampProgress(p) * Math.PI),
  }), "◎"),
];
