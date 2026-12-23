import type { CSSProperties } from "react";
import type { TextObject } from "../../schemas/project";
import type { AnimationVisual } from "../../animations/types";
import { fitTextSize } from "../../utils/layout";
import { getVisibleText, isWordCarouselAnimation, WORDS_SLIDE_REVERSE_ANIMATION_ID } from "./reveal";
import { WordCarousel } from "./WordCarousel";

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

  return (
    <div style={{ ...style, fontFamily: object.fontFamily, fontSize: fitTextSize(object.content, object.fontSize, object.width, object.height), lineHeight: 1.1, fontWeight: object.fontWeight, textAlign: object.align, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
      {isWordCarouselAnimation(object.animationId)
        ? <WordCarousel content={text} progress={progress} reverse={object.animationId === WORDS_SLIDE_REVERSE_ANIMATION_ID} />
        : <>{visibleText}{object.animationId === "text-typewriter-caret" && progress < 1 ? <span style={{ display: "inline-block", width: "0.08em", height: "1em", marginLeft: "0.06em", background: "currentColor", verticalAlign: "-0.12em", opacity: Math.floor(progress * 10) % 2 === 0 ? 1 : 0 }}> </span> : null}</>}
      {object.animationId === "text-underline" && (
        <div style={{ height: 5, width: `${(visual.underline ?? 0) * 100}%`, background: object.color, marginTop: 10, borderRadius: 9 }} />
      )}
    </div>
  );
}
