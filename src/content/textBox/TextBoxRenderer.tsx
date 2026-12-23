import type { CSSProperties } from "react";
import { getAnimation } from "../../animations/registry";
import type { AnimationVisual } from "../../animations/types";
import type { TextBoxObject } from "../../schemas/project";
import { getVisibleText, isWordCarouselAnimation, WORDS_SLIDE_REVERSE_ANIMATION_ID } from "../text/reveal";
import { WordCarousel } from "../text/WordCarousel";
import { getTextBoxTextLayout } from "./layout";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function TextBoxRenderer({
  object,
  style,
  progress,
  visual,
  textProgress,
}: {
  object: TextBoxObject;
  style: CSSProperties;
  progress: number;
  visual: AnimationVisual;
  textProgress: number | null;
}) {
  const drawing = object.animationId === "shape-draw";
  const boxReveal = visual.revealed ?? progress;
  const radius = Math.min(26, Math.max(10, Math.min(object.width, object.height) * 0.12));
  const { padX, padY, fittedSize } = getTextBoxTextLayout(object.text, object.textAnimationId, object.textFontSize, object.width, object.height);
  const textPhaseProgress = textProgress === null ? 0 : clamp(textProgress);
  const textVisual = getAnimation(object.textAnimationId)?.evaluate(textPhaseProgress) ?? { opacity: textPhaseProgress };
  const visibleText = getVisibleText(object.text, object.textAnimationId, textPhaseProgress);
  const justify = object.textAlign === "left" ? "flex-start" : object.textAlign === "right" ? "flex-end" : "center";
  return (
    <div style={{ ...style, display: "flex" }}>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          background: object.color,
          borderRadius: radius,
          boxShadow: "0 10px 26px rgba(23, 35, 61, .16)",
          overflow: "hidden",
          clipPath: drawing ? `inset(0 ${100 - clamp(boxReveal) * 100}% 0 0)` : undefined,
        }}
      >
        {textProgress !== null && object.text.trim() !== "" && (
          <div style={{ position: "absolute", left: padX, right: padX, top: padY, bottom: padY, display: "flex", alignItems: "center", justifyContent: justify, overflow: "hidden" }}>
            <div
              style={{
                width: "100%",
                color: object.textColor,
                fontFamily: "Inter, Arial, sans-serif",
                fontSize: fittedSize,
                fontWeight: 700,
                lineHeight: 1.15,
                textAlign: object.textAlign,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                opacity: textVisual.opacity ?? 1,
                transform: `translate(${textVisual.translateX ?? 0}px, ${textVisual.translateY ?? 0}px) scale(${textVisual.scale ?? 1}) rotate(${textVisual.rotation ?? 0}deg)`,
                transformOrigin: "center",
                clipPath: textVisual.clip,
              }}
            >
              {isWordCarouselAnimation(object.textAnimationId)
                ? <WordCarousel content={object.text} progress={textPhaseProgress} reverse={object.textAnimationId === WORDS_SLIDE_REVERSE_ANIMATION_ID} />
                : <>{visibleText}{object.textAnimationId === "text-typewriter-caret" && textPhaseProgress < 1 ? <span style={{ display: "inline-block", width: "0.08em", height: "1em", marginLeft: "0.06em", background: "currentColor", verticalAlign: "-0.12em", opacity: Math.floor(textPhaseProgress * 10) % 2 === 0 ? 1 : 0 }}> </span> : null}</>}
              {object.textAnimationId === "text-underline" && (
                <div style={{ height: 4, width: `${(textVisual.underline ?? 0) * 100}%`, background: object.textColor, marginTop: 6, borderRadius: 4 }} />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
