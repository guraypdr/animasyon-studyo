import type { CSSProperties } from "react";
import type { TextObject } from "../../schemas/project";
import type { AnimationVisual } from "../../animations/types";
import { fitTextSize } from "../../utils/layout";
import { getVisibleText, isWordCarouselAnimation, WORDS_SLIDE_REVERSE_ANIMATION_ID } from "./reveal";
import { WordCarousel } from "./WordCarousel";

const clampProgress = (value: number) => Math.max(0, Math.min(1, value));

export function TextRenderer({
  object,
  style,
  progress,
  visual,
}: {
  object: TextObject;
  style: CSSProperties;
  progress: number;
  visual: AnimationVisual;
}) {
  const text = object.content;
  const visibleText = getVisibleText(text, object.animationId, progress);
  const wordBlur = object.animationId === "text-words-blur";
  const lettersDrawThicken = object.animationId === "text-letters-draw-thicken";
  const words = text.trim().split(/\s+/).filter(Boolean);
  const characters = Array.from(text);

  return (
    <div style={{ ...style, fontFamily: object.fontFamily, fontSize: fitTextSize(object.content, object.fontSize, object.width, object.height), lineHeight: 1.1, fontWeight: object.fontWeight, textAlign: object.align, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
      {isWordCarouselAnimation(object.animationId)
        ? <WordCarousel content={text} progress={progress} reverse={object.animationId === WORDS_SLIDE_REVERSE_ANIMATION_ID} />
        : lettersDrawThicken
          ? <>{characters.map((character, index) => {
            const characterProgress = clampProgress(progress * (characters.length + 2) - index);
            const weight = 300 + Math.round(600 * characterProgress);
            const strokeWidth = Math.max(0, (1 - characterProgress) * 1.2);
            return <span key={`${character}-${index}`} style={{ display: "inline", fontWeight: weight, opacity: clampProgress(characterProgress * 1.8), WebkitTextStroke: `${strokeWidth}px currentColor`, textShadow: strokeWidth > 0 ? `0 0 ${strokeWidth * 2}px currentColor` : undefined }}>{character === " " ? "\u00A0" : character}</span>;
          })}</>
        : wordBlur
          ? <>{words.map((word, index) => {
            const wordProgress = clampProgress(progress * (words.length + 1) - index);
            return <span key={`${word}-${index}`} style={{ display: "inline-block", marginRight: "0.24em", opacity: wordProgress, filter: `blur(${12 * (1 - wordProgress)}px)`, transform: `translateY(${(1 - wordProgress) * 8}px)` }}>{word}</span>;
          })}</>
        : <>{visibleText}{object.animationId === "text-typewriter-caret" && progress < 1 ? <span style={{ display: "inline-block", width: "0.08em", height: "1em", marginLeft: "0.06em", background: "currentColor", verticalAlign: "-0.12em", opacity: Math.floor(progress * 10) % 2 === 0 ? 1 : 0 }}> </span> : null}</>}
      {object.animationId === "text-underline" && (
        <div style={{ height: 5, width: `${(visual.underline ?? 0) * 100}%`, background: object.color, marginTop: 10, borderRadius: 9 }} />
      )}
    </div>
  );
}
