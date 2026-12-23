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
  createAnimation("text-slide-up", "Yukarıdan ortaya", "text", "Metin yukarıdan kayarak sahneye girer.", p => ({ opacity: easeProgress(p), translateY: -180 * (1 - easeProgress(p)) }), "↑"),
  createAnimation("text-slide-down", "Alttan ortaya", "text", "Metin alttan kayarak sahneye girer.", p => ({ opacity: easeProgress(p), translateY: 180 * (1 - easeProgress(p)) }), "↓"),
  createAnimation("text-words-wave", "Kelimeler dalgalanarak", "text", "Kelimeler dalga şeklinde sırayla belirir.", p => ({ opacity: 1, revealed: clampProgress(p), translateY: -8 * Math.sin(clampProgress(p) * Math.PI) }), "≈"),
  createAnimation("text-letters-random", "Harfler rastgele sıra ile", "text", "Harfler rastgele sırayla doğru metne oturur.", p => ({ opacity: 1, revealed: clampProgress(p) }), "⌘"),
  createAnimation("text-typewriter-caret", "İmleçli daktilo efekti", "text", "Metin daktilo gibi yazılırken yanıp sönen imleç görünür.", p => ({ opacity: 1, revealed: clampProgress(p) }), "▌"),
  createAnimation("text-mask-right", "Sağdan sola maske", "text", "Metin sağdan sola açılan bir maskeyle görünür.", p => ({ opacity: 1, clip: `inset(0 0 0 ${100 - easeProgress(p) * 100}%)` }), "▰"),
  createAnimation("text-blur", "Blur’dan netleşme", "text", "Metin bulanıktan net görünümüne geçer.", p => ({ opacity: easeProgress(p), blur: 14 * (1 - easeProgress(p)), scale: 0.92 + 0.08 * easeProgress(p) }), "◎"),
  createAnimation("text-scale-rotate", "Dönerek büyüyerek", "text", "Metin hafif dönerek büyüyerek belirir.", p => ({ opacity: easeProgress(p), scale: 0.65 + 0.35 * easeProgress(p), rotation: -12 * (1 - easeProgress(p)) }), "⟳"),
  createAnimation("text-scratchy-film", "Scratchy Film", "text", "Eski film hissiyle hafif titreşimli, flicker’lı ve kırpılmış metin belirişi.", p => {
    const eased = easeProgress(p);
    const jitter = p > 0.05 && p < 0.95 ? Math.sin(p * 91) * 3 * (1 - eased) : 0;
    const flicker = p > 0.3 && p < 0.75 ? 0.82 + Math.sin(p * 47) * 0.18 : 1;
    return {
      opacity: eased * flicker,
      translateX: jitter,
      translateY: Math.cos(p * 73) * 1.5 * (1 - eased),
      blur: (1 - eased) * 2,
      clip: `inset(${(1 - eased) * 8}% ${(1 - eased) * 4}% ${(1 - eased) * 6}% ${(1 - eased) * 3}%)`,
    };
  }, "▧"),
  createAnimation("text-words-blur", "Word by Word Blur", "text", "Metin kelime kelime, bulanıklıktan netliğe geçerek belirir.", p => ({ opacity: 1, revealed: clampProgress(p), blur: 12 * (1 - easeProgress(p)) }), "≋"),
  createAnimation("text-foggy-in", "Foggy In", "text", "Metin yoğun sis/blur etkisinden net hale gelir.", p => ({
    opacity: easeProgress(p),
    blur: 24 * (1 - easeProgress(p)),
    contrast: 0.55 + 0.45 * easeProgress(p),
    scale: 0.96 + 0.04 * easeProgress(p),
  }), "≡"),
  createAnimation("text-clockwise-entry", "Clockwise Entry", "text", "Metin saat yönünde 360 derecelik dönüşle sahneye gelir.", p => ({ opacity: easeProgress(p), rotation: 360 * (1 - easeProgress(p)), scale: 0.7 + 0.3 * easeProgress(p) }), "↻"),
  createAnimation("text-bounce", "Text Bounce", "text", "Metin elastik yaylanma hareketiyle yerine oturur.", p => {
    const eased = easeProgress(p);
    const bounce = p < 0.72
      ? 1 + Math.abs(Math.sin(p * Math.PI * 3.5)) * 0.12 * (1 - p / 0.72)
      : 1;
    return { opacity: eased, scale: 0.7 + 0.3 * eased * bounce, translateY: p < 0.72 ? -24 * Math.sin(p / 0.72 * Math.PI) : 0 };
  }, "↟"),
  createAnimation("text-exposure", "Exposure", "text", "Metin aşırı ışıklandırılmış bir kareden normal tona gelir.", p => ({
    opacity: easeProgress(p),
    brightness: 1.8 - 0.8 * easeProgress(p),
    contrast: 0.5 + 0.5 * easeProgress(p),
    blur: 5 * (1 - easeProgress(p)),
  }), "☀"),
  createAnimation("text-back-flip", "Back Flip", "text", "Metin Y ekseninde ters dönüş yaparak sahneye gelir.", p => ({ opacity: easeProgress(p), rotationY: 180 * (1 - easeProgress(p)), scale: 0.82 + 0.18 * easeProgress(p) }), "↺"),
  createAnimation("text-letters-draw-thicken", "Harfler çizilerek kalınlaşsın", "text", "Her harf ince çizgiyle oluşur, ardından kalınlığa oturur.", p => ({ opacity: 1, revealed: clampProgress(p), strokeWidth: 1 + 5 * easeProgress(p) }), "Aa"),
];
