import { createAnimation, easeProgress, clampProgress } from "../createAnimation";

export const textAnimations = [
  createAnimation("text-slide-left", "Soldan ortaya", "text", "Metin soldan kayarak sahneye girer.", p => ({ opacity: easeProgress(p), translateX: -180 * (1 - easeProgress(p)) }), "←"),
  createAnimation("text-slide-right", "Sağdan ortaya", "text", "Metin sağdan kayarak sahneye girer.", p => ({ opacity: easeProgress(p), translateX: 180 * (1 - easeProgress(p)) }), "→"),
  createAnimation("text-scale", "Büyüyerek belirme", "text", "Metin yumuşakça büyüyerek görünür.", p => ({ opacity: easeProgress(p), scale: 0.65 + 0.35 * easeProgress(p) }), "↗"),
  createAnimation("text-words", "Kelimeler sırayla", "text", "Kelimeler sırayla görünür.", p => ({ opacity: 1, revealed: clampProgress(p) }), "▤"),
  createAnimation("text-words-slide", "Kelimeler sırayla kayarak", "text", "Kelimeler kutuda sırayla yer alır: biri soldan çıkarken sonraki sağdan girer.", p => ({ opacity: 1, revealed: clampProgress(p) }), "⇥"),
  createAnimation("text-words-slide-reverse", "Kelimeler sırayla kayarak (ters yön)", "text", "Kelimeler kutuda sırayla yer alır: biri sağdan çıkarken sonraki soldan girer.", p => ({ opacity: 1, revealed: clampProgress(p) }), "⇤"),
  createAnimation("text-letters", "Harfler sırayla", "text", "Harfler sırayla görünür.", p => ({ opacity: 1, revealed: clampProgress(p) }), "Aa"),
  createAnimation("text-mask", "Maske ile açılma", "text", "Metin soldan sağa açılan bir maskeyle görünür.", p => ({ opacity: 1, clip: `inset(0 ${100 - easeProgress(p) * 100}% 0 0)` }), "▰"),
  createAnimation("text-typewriter", "Daktilo efekti", "text", "Karakterler yazılıyormuş gibi belirir.", p => ({ opacity: 1, revealed: clampProgress(p) }), "⌨"),
  createAnimation("text-underline", "Alt çizgi çizimi", "text", "Metin görünürken alt çizgi soldan sağa çizilir.", p => ({ opacity: 1, underline: easeProgress(p) }), "＿"),
  createAnimation("text-progressive", "Aşamalı ortaya çıkış", "text", "Metin yumuşakça ve aşamalı biçimde görünür.", p => ({ opacity: easeProgress(p) }), "◌"),
];
