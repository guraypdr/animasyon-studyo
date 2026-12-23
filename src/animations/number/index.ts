import { createAnimation, easeProgress } from "../createAnimation";

export const numberAnimations = [
  createAnimation("number-count-up", "Artan sayaç", "number", "Değer hedef sayıya doğru artar.", p => ({ revealed: easeProgress(p) }), "↗"),
  createAnimation("number-count-down", "Azalan sayaç", "number", "Değer hedef sayıya doğru azalır.", p => ({ revealed: easeProgress(p) }), "↘"),
  createAnimation("number-percent", "Yüzde sayacı", "number", "Yüzde değeri sayarak artar.", p => ({ revealed: easeProgress(p) }), "%"),
  createAnimation("number-mechanical", "Mekanik dönen sayı", "number", "Sayı kısa bir dönüşle hedef değere ulaşır.", p => ({ revealed: easeProgress(p), rotation: (1 - easeProgress(p)) * 18, opacity: easeProgress(p) }), "⟳"),
  createAnimation("number-digits", "Basamaklar sırayla", "number", "Sayı basamakları sırayla belirir.", p => ({ revealed: easeProgress(p) }), "123"),
  createAnimation("number-bar", "Sayı ve ilerleme çubuğu", "number", "Sayaç değerine eşlik eden bir dolum çubuğu gösterir.", p => ({ revealed: easeProgress(p) }), "▰"),
  createAnimation("number-ring", "Sayı ve dairesel gösterge", "number", "Sayaç değerine eşlik eden dairesel göstergeyi doldurur.", p => ({ revealed: easeProgress(p) }), "◉"),
];
