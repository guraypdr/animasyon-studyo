import { describe, expect, it } from "vitest";
import { DEFAULT_TEXT_BOX, sceneObjectSchema, sceneSchema } from "../schemas/project";
import { getSceneDurationInFrames } from "../renderer/sceneTimeline";
import { getObjectAnimationDuration, getObjectClipDuration, isTextBoxObject } from "./timing";
import { evaluateExit, getExitState } from "./exit";
import { applyEasing } from "./createAnimation";
import { getVisibleText, getWordCarouselPosition, isWordCarouselAnimation, WORD_CAROUSEL_TRANSITION } from "../content/text/reveal";
import { getTextBoxTextLayout } from "../content/textBox/layout";

const starFixture = {
  id: "shape-star",
  type: "shape",
  x: 40,
  y: 40,
  width: 200,
  height: 200,
  animationId: "shape-fade-scale",
  duration: 1.5,
  delay: 0.5,
  holdDuration: 2,
  preAnimationVisibility: "hidden",
  endBehavior: "hold",
  exitAnimationId: "fade",
  exitDuration: 0.8,
  exitDelay: 0,
  easingType: "ease-in-out",
  shapeKind: "star",
  color: "#334155",
  strokeWidth: 4,
};

const textBoxFixture = {
  id: "text-box",
  type: "text-box",
  x: 40,
  y: 40,
  width: 480,
  height: 150,
  animationId: "shape-box-open",
  duration: 1.5,
  delay: 0.5,
  holdDuration: 2,
  preAnimationVisibility: "hidden",
  endBehavior: "hold",
  exitAnimationId: "fade",
  exitDuration: 0.8,
  exitDelay: 0,
  easingType: "ease-in-out",
  color: "#315efb",
};

describe("text box object", () => {
  it("includes hold and exit time in the full timeline clip", () => {
    const star = sceneObjectSchema.parse({
      ...starFixture,
      endBehavior: "exit",
      exitDuration: 1,
      exitDelay: 0.5,
      holdDuration: 2,
    });
    expect(getObjectClipDuration(star)).toBe(5);
  });

  it("provides linear and easing progress curves", () => {
    expect(applyEasing(0.5, "linear")).toBe(0.5);
    expect(applyEasing(0.5, "ease-in")).toBe(0.25);
    expect(applyEasing(0.5, "ease-out")).toBe(0.75);
    expect(applyEasing(0.5, "ease-in-out")).toBe(0.5);
  });
  it("adds generic exit timing for every scene object", () => {
    const star = sceneObjectSchema.parse({
      ...starFixture,
      endBehavior: "exit",
      exitAnimationId: "slide-left",
      exitDuration: 1,
      exitDelay: 0.5,
    });
    expect(getExitState(star, 29, 30)).toMatchObject({ started: false, progress: 0, visible: true });
    expect(getExitState(star, 150, 30)).toMatchObject({ started: true, visible: true });
    expect(getExitState(star, 180, 30)).toMatchObject({ started: true, visible: false });
    expect(evaluateExit(star, 1)).toMatchObject({ opacity: 0, translateX: -160 });
  });

  it("fills text box defaults and keeps shapes free of text box fields", () => {
    const star = sceneObjectSchema.parse(starFixture);
    const box = sceneObjectSchema.parse(textBoxFixture);
    expect(box).toMatchObject({
      type: "text-box",
      text: DEFAULT_TEXT_BOX.text,
      textColor: DEFAULT_TEXT_BOX.textColor,
      textFontSize: DEFAULT_TEXT_BOX.textFontSize,
      textAlign: DEFAULT_TEXT_BOX.textAlign,
      textAnimationId: DEFAULT_TEXT_BOX.textAnimationId,
      textDuration: DEFAULT_TEXT_BOX.textDuration,
    });
    expect("text" in star).toBe(false);
    expect("shapeKind" in box).toBe(false);
  });

  it("migrates text boxes saved as shapes into the separate text box type", () => {
    const legacy = sceneObjectSchema.parse({
      ...starFixture,
      shapeKind: "text-box",
      text: "Eski kayıt",
      textAnimationId: "text-words",
      textDuration: 1.4,
    });
    expect(legacy).toMatchObject({ type: "text-box", animationId: "shape-fade-scale", text: "Eski kayıt", textAnimationId: "text-words", textDuration: 1.4 });
    expect("shapeKind" in legacy).toBe(false);
    expect("strokeWidth" in legacy).toBe(false);
  });

  it("validates text box content and timing", () => {
    expect(sceneObjectSchema.safeParse({ ...textBoxFixture, text: "a".repeat(301) }).success).toBe(false);
    expect(sceneObjectSchema.safeParse({ ...textBoxFixture, textFontSize: 8 }).success).toBe(false);
    expect(sceneObjectSchema.safeParse({ ...textBoxFixture, textDuration: 0.1 }).success).toBe(false);
    expect(sceneObjectSchema.safeParse({ ...textBoxFixture, textDuration: 30.1 }).success).toBe(false);
    expect(sceneObjectSchema.safeParse({ ...textBoxFixture, textAlign: "justify" }).success).toBe(false);
  });

  it("adds the text animation time after the box animation", () => {
    const box = sceneObjectSchema.parse({ ...textBoxFixture, textDuration: 1.2 });
    const star = sceneObjectSchema.parse(starFixture);
    expect(isTextBoxObject(box)).toBe(true);
    expect(isTextBoxObject(star)).toBe(false);
    expect(getObjectAnimationDuration(box)).toBeCloseTo(2.7);
    expect(getObjectAnimationDuration(star)).toBe(1.5);

    const scene = sceneSchema.parse({ id: "scene", name: "Metin kutusu", width: 1280, height: 720, objects: [box] });
    expect(getSceneDurationInFrames(scene, 30)).toBe(Math.ceil((0.5 + 2.7 + 2 + 1) * 30));
    const starScene = sceneSchema.parse({ id: "scene", name: "Şekil", width: 1280, height: 720, objects: [star] });
    expect(getSceneDurationInFrames(starScene, 30)).toBe(180);
  });

  it("reveals words and letters inside the box with the shared text logic", () => {
    expect(getVisibleText("Merhaba dünya", "text-words", 0.5)).toBe("Merhaba ");
    expect(getVisibleText("abc", "text-letters", 0.3)).toBe("a");
    expect(getVisibleText("abc", "text-typewriter-caret", 0.3)).toBe("a");
    expect(getVisibleText("abc", "text-words-wave", 0.5)).toBe("ab");
    expect(getVisibleText("abc", "text-letters-random", 1)).toBe("abc");
    expect(getVisibleText("abc", "text-scale", 0)).toBe("abc");
  });

  it("moves words through the text box like a carousel in both directions", () => {
    expect(getWordCarouselPosition(1, 0.5)).toBe(0);
    expect(getWordCarouselPosition(3, 0)).toBe(0);
    expect(getWordCarouselPosition(3, 1)).toBe(2);
    const slot = 1 / 3;
    const firstStart = slot * (1 - WORD_CAROUSEL_TRANSITION);
    const firstEnd = slot;
    const secondStart = slot * (2 - WORD_CAROUSEL_TRANSITION);
    const secondEnd = slot * 2;
    expect(getWordCarouselPosition(3, firstStart / 2)).toBe(0);
    expect(getWordCarouselPosition(3, (firstStart + firstEnd) / 2)).toBeCloseTo(0.5);
    expect(getWordCarouselPosition(3, (firstEnd + secondStart) / 2)).toBe(1);
    expect(getWordCarouselPosition(3, (secondStart + secondEnd) / 2)).toBeCloseTo(1.5);
    expect(isWordCarouselAnimation("text-words-slide")).toBe(true);
    expect(isWordCarouselAnimation("text-words-slide-reverse")).toBe(true);
    expect(isWordCarouselAnimation("text-words")).toBe(false);
    expect(DEFAULT_TEXT_BOX.textAnimationId).toBe("text-words-slide");
  });

  it("fits the carousel text size to the longest word instead of the whole sentence", () => {
    const text = "Fotosentez bitkilerin ışık enerjisini kullanarak besin üretir";
    const carousel = getTextBoxTextLayout(text, "text-words-slide", 48, 480, 150);
    const plain = getTextBoxTextLayout(text, "text-scale", 48, 480, 150);
    expect(carousel.fittedSize).toBe(48);
    expect(plain.fittedSize).toBeLessThan(48);
    expect(getTextBoxTextLayout("Kısa metin", "text-words-slide-reverse", 60, 480, 150).fittedSize).toBe(60);
  });
});
