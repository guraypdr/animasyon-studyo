import { createAnimation, easeProgress } from "../createAnimation";

export const numberAnimations = [
  createAnimation("number-count-up", "Artan sayaç", "number", "Değer hedef sayıya doğru artar.", p => ({ revealed: easeProgress(p) }), "↗"),
  createAnimation("number-count-down", "Azalan sayaç", "number", "Değer hedef sayıya doğru azalır.", p => ({ revealed: easeProgress(p) }), "↘"),
  createAnimation("number-percent", "Yüzde sayacı", "number", "Yüzde değeri sayarak artar.", p => ({ revealed: easeProgress(p) }), "%"),
  createAnimation("number-mechanical", "Mekanik dönen sayı", "number", "Sayı kısa bir dönüşle hedef değere ulaşır.", p => ({ revealed: easeProgress(p), rotation: (1 - easeProgress(p)) * 18, opacity: easeProgress(p) }), "⟳"),
  createAnimation("number-digits", "Basamaklar sırayla", "number", "Sayı basamakları sırayla belirir.", p => ({ revealed: easeProgress(p) }), "123"),
  createAnimation("number-bar", "Sayı ve ilerleme çubuğu", "number", "Sayaç değerine eşlik eden bir dolum çubuğu gösterir.", p => ({ revealed: easeProgress(p) }), "▰"),
  createAnimation("number-ring", "Sayı ve dairesel gösterge", "number", "Sayaç değerine eşlik eden dairesel göstergeyi doldurur.", p => ({ revealed: easeProgress(p) }), "◉"),
  createAnimation("number-slide-up", "Yukarıdan kayarak gelsin", "number", "Sayı yukarıdan kayarak belirir.", p => ({ revealed: easeProgress(p), opacity: easeProgress(p), translateY: -80 * (1 - easeProgress(p)) }), "↑"),
  createAnimation("number-slide-down", "Alttan kayarak gelsin", "number", "Sayı alttan kayarak belirir.", p => ({ revealed: easeProgress(p), opacity: easeProgress(p), translateY: 80 * (1 - easeProgress(p)) }), "↓"),
  createAnimation("number-digital", "Dijital sayaç", "number", "Sayı dijital saat görünümünde değiştirilir.", p => ({ revealed: easeProgress(p), opacity: easeProgress(p) }), "88"),
  createAnimation("number-random-target", "Rastgele değerlerden hedefe", "number", "Sayaç rastgele değerler geçişinden sonra hedef sayıya oturur.", p => ({ revealed: easeProgress(p), opacity: easeProgress(p) }), "⟳"),
  createAnimation("number-positive-negative", "Pozitif/negatif geçiş", "number", "Negatif ve pozitif değerler ayrı bir geçiş hissiyle sayılır.", p => ({ revealed: easeProgress(p), scale: 0.9 + 0.1 * easeProgress(p) }), "±"),
  createAnimation("number-bounce", "Sıçrayarak sayaç", "number", "Sayı kısa bir sıçramayla hedef değere ulaşır.", p => ({ revealed: easeProgress(p), opacity: easeProgress(p), scale: 0.75 + 0.25 * Math.abs(Math.sin(easeProgress(p) * Math.PI * 2)) }), "↟"),
  createAnimation("number-digits-scroll", "Basamak kaydırmalı sayaç", "number", "Rakamlar aşağıdan yukarı kayarak değişir.", p => ({ revealed: easeProgress(p) }), "123"),
];
