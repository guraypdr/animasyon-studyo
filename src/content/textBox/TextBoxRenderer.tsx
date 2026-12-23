import type { CSSProperties } from "react";
import { getAnimation } from "../../animations/registry";
import type { AnimationVisual } from "../../animations/types";
import type { TextBoxObject } from "../../schemas/project";
import { getVisibleText, isWordCarouselAnimation, WORDS_SLIDE_REVERSE_ANIMATION_ID } from "../text/reveal";
import { WordCarousel } from "../text/WordCarousel";
import { getTextBoxTextLayout } from "./layout";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

function hexToRgb(hex: string) {
  const value = hex.replace("#", "");
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

function mixHex(from: string, to: string, progress: number) {
  const start = hexToRgb(from);
  const end = hexToRgb(to);
  const p = clamp(progress);
  const rgb = start.map((channel, index) => Math.round(channel + (end[index]! - channel) * p));
  return `#${rgb.map(channel => channel.toString(16).padStart(2, "0")).join("")}`;
}

export function TextBoxRenderer({
  object,
  style,
  progress,
  visual,
  textProgress,
  colorTransitionProgress,
}: {
  object: TextBoxObject;
  style: CSSProperties;
  progress: number;
  visual: AnimationVisual;
  textProgress: number | null;
  colorTransitionProgress: number;
}) {
  const drawing = object.animationId === "shape-draw";
  const boxReveal = visual.revealed ?? progress;
  const radius = Math.min(object.borderRadius, Math.min(object.width, object.height) / 2);
  const { padX, padY, fittedSize } = getTextBoxTextLayout(object.text, object.textAnimationId, object.textFontSize, object.width, object.height);
  const textPhaseProgress = textProgress === null ? 0 : clamp(textProgress);
  const textVisual = getAnimation(object.textAnimationId)?.evaluate(textPhaseProgress) ?? { opacity: textPhaseProgress };
  const visibleText = getVisibleText(object.text, object.textAnimationId, textPhaseProgress);
  const justify = object.textAlign === "left" ? "flex-start" : object.textAlign === "right" ? "flex-end" : "center";
  const transitionProgress = object.colorTransitionEnabled ? colorTransitionProgress : 0;
  const startColor = mixHex(object.color, object.colorTransitionEnd, transitionProgress);
  const gradientEndColor = mixHex(object.gradientEndColor, object.colorTransitionEnd, transitionProgress);
  const background = object.backgroundMode === "gradient"
    ? `linear-gradient(${object.gradientAngle}deg, ${startColor}, ${gradientEndColor})`
    : startColor;
  return (
    <div style={{ ...style, display: "flex" }}>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          background,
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
                : object.textAnimationId === "text-letters-draw-thicken"
                  ? <>{Array.from(object.text).map((character, index, characters) => {
                    const characterProgress = clamp(textPhaseProgress * (characters.length + 2) - index);
                    const weight = 300 + Math.round(600 * characterProgress);
                    const strokeWidth = Math.max(0, (1 - characterProgress) * 1.2);
                    return <span key={`${character}-${index}`} style={{ display: "inline", fontWeight: weight, opacity: clamp(characterProgress * 1.8), WebkitTextStroke: `${strokeWidth}px currentColor`, textShadow: strokeWidth > 0 ? `0 0 ${strokeWidth * 2}px currentColor` : undefined }}>{character === " " ? "\u00A0" : character}</span>;
                  })}</>
                : object.textAnimationId === "text-words-blur"
                  ? <>{object.text.trim().split(/\s+/).filter(Boolean).map((word, index, words) => {
                    const wordProgress = clamp(textPhaseProgress * (words.length + 1) - index);
                    return <span key={`${word}-${index}`} style={{ display: "inline-block", marginRight: "0.24em", opacity: wordProgress, filter: `blur(${12 * (1 - wordProgress)}px)`, transform: `translateY(${(1 - wordProgress) * 8}px)` }}>{word}</span>;
                  })}</>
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
