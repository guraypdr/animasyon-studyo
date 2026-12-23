export const WORDS_SLIDE_ANIMATION_ID = "text-words-slide";
export const WORDS_SLIDE_REVERSE_ANIMATION_ID = "text-words-slide-reverse";
export const WORD_CAROUSEL_TRANSITION = 0.45;

export function isWordCarouselAnimation(animationId: string) {
  return animationId === WORDS_SLIDE_ANIMATION_ID || animationId === WORDS_SLIDE_REVERSE_ANIMATION_ID;
}

/** Longest word shown in a carousel slide; used to size text per visible word. */
export function getWordCarouselFitContent(content: string) {
  return content.trim().split(/\s+/).reduce((longest, word) => word.length > longest.length ? word : longest, "");
}

export function getVisibleText(content: string, animationId: string, progress: number) {
  if (!["text-words", "text-words-blur", "text-letters", "text-letters-draw-thicken", "text-typewriter", "text-typewriter-caret", "text-letters-random", "text-words-wave"].includes(animationId)) return content;
  if (animationId === "text-letters-random") {
    const chars = Array.from(content);
    const count = Math.ceil(clamp(progress) * chars.length);
    const randomOrder = chars.map((_, index) => (index * 7 + 3) % chars.length);
    const uniqueOrder = [...new Set(randomOrder)].slice(0, count);
    return chars.map((char, index) => uniqueOrder.includes(index) ? char : " ").join("");
  }
  const parts = animationId === "text-words" || animationId === "text-words-blur" ? content.split(/(\s+)/) : Array.from(content);
  const count = Math.ceil(progress * parts.filter(part => !/^\s+$/.test(part)).length);
  let seen = 0;
  return parts.map(part => {
    if (/^\s+$/.test(part)) return part;
    if (seen++ < count) return part;
    return "";
  }).join("");
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));

/**
 * Position (0 … wordCount-1) of the word carousel for a given animation progress.
 * Each word dwells in the box, then slides out while the next word slides in.
 */
export function getWordCarouselPosition(wordCount: number, progress: number) {
  if (wordCount <= 1) return 0;
  const p = clamp(progress);
  const slot = 1 / wordCount;
  for (let index = 0; index < wordCount - 1; index += 1) {
    const start = slot * (index + 1 - WORD_CAROUSEL_TRANSITION);
    const end = slot * (index + 1);
    if (p < start) return index;
    if (p < end) {
      const t = (p - start) / (end - start);
      const eased = t * t * (3 - 2 * t);
      return index + eased;
    }
  }
  return wordCount - 1;
}
