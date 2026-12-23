import { z } from "zod";
import { shapeKindIds } from "../content/shape/catalog";

export const commonObjectSchema = z.object({
  id: z.string().min(1),
  type: z.enum(["text", "number", "chart", "table", "shape", "text-box", "image", "audio"]),
  x: z.number().min(0).max(1280),
  y: z.number().min(0).max(720),
  width: z.number().min(40).max(1280),
  height: z.number().min(32).max(720),
  animationId: z.string(),
  duration: z.number().min(0.2).max(30),
  delay: z.number().min(0).max(30),
  holdDuration: z.number().min(0).max(30).default(2),
  preAnimationVisibility: z.enum(["hidden", "visible"]).default("hidden"),
  endBehavior: z.enum(["hold", "hide", "exit"]).default("hold"),
  exitAnimationId: z.enum(["none", "fade", "slow-fade-out", "slide-left", "slide-right", "slide-up", "slide-down", "scale"]).default("fade"),
  exitDuration: z.number().min(0.2).max(30).default(0.8),
  exitDelay: z.number().min(0).max(30).default(0),
  easingType: z.enum(["linear", "ease-in", "ease-out", "ease-in-out"]).default("ease-in-out"),
});

export const textObjectSchema = commonObjectSchema.extend({
  type: z.literal("text"),
  content: z.string().max(500),
  fontFamily: z.string(),
  fontSize: z.number().min(12).max(160),
  color: z.string(),
  fontWeight: z.number().min(300).max(900),
  align: z.enum(["left", "center", "right"]),
});

export const numberObjectSchema = commonObjectSchema.extend({
  type: z.literal("number"),
  from: z.number().finite().min(-999_999_999_999).max(999_999_999_999),
  to: z.number().finite().min(-999_999_999_999).max(999_999_999_999),
  decimals: z.number().int().min(0).max(6),
  thousandsSeparator: z.boolean(),
  suffix: z.string().max(6),
  color: z.string(),
  fontFamily: z.string(),
  fontSize: z.number().min(14).max(180),
});

export const chartObjectSchema = commonObjectSchema.extend({
  type: z.literal("chart"),
  chartType: z.enum(["column", "line", "area", "horizontal-bar", "pie"]).default("column"),
  title: z.string().max(80),
  minValue: z.number(),
  maxValue: z.number(),
  autoScale: z.boolean(),
  color: z.string(),
  titleAnimationId: z.enum(["none", "fade", "slide-left", "slide-right", "slide-up", "slide-down", "scale"]).default("none"),
  axisAnimationId: z.enum(["none", "fade", "sequence", "slide-up", "slide-down", "draw"]).default("none"),
  captionAnimationId: z.enum(["none", "fade", "sequence", "slide-left", "slide-right", "scale"]).default("none"),
  data: z.array(z.object({
    id: z.string(),
    label: z.string().max(24),
    value: z.number(),
  })).min(2).max(12),
});

export const tableObjectSchema = commonObjectSchema.extend({
  type: z.literal("table"),
  title: z.string().max(80),
  headers: z.array(z.string().max(40)).min(2).max(8),
  rows: z.array(z.object({
    id: z.string().min(1),
    cells: z.array(z.string().max(100)).min(2).max(8),
  })).min(1).max(12),
  color: z.string(),
  headerColor: z.string(),
  backgroundColor: z.string(),
  fontSize: z.number().min(10).max(48),
  columnWidths: z.array(z.number().min(10).max(90)).max(8).default([]),
  columnAlignments: z.array(z.enum(["left", "center", "right"])).max(8).default([]),
  striped: z.boolean().default(true),
  borderStyle: z.enum(["none", "solid", "dashed", "dotted", "double"]).default("solid"),
  borderColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#e8ebf2"),
  borderWidth: z.number().min(0).max(8).default(1),
  cellBackgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#ffffff"),
  zebraBackgroundColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#f6f8fc"),
  titleAnimationId: z.enum(["none", "fade", "slide-left", "slide-right", "slide-up", "slide-down", "scale"]).default("none"),
  headerAnimationId: z.enum(["none", "fade", "slide-left", "slide-right", "slide-up", "slide-down", "scale", "sequence"]).default("none"),
});

export const DEFAULT_TEXT_BOX = {
  text: "Metin kutusu",
  textColor: "#ffffff",
  textFontSize: 34,
  textAlign: "center",
  textAnimationId: "text-words-slide",
  textDuration: 1.2,
} as const;

export const shapeObjectSchema = commonObjectSchema.extend({
  type: z.literal("shape"),
  shapeKind: z.enum(shapeKindIds),
  fillMode: z.enum(["filled", "outline"]).default("filled"),
  color: z.string(),
  strokeWidth: z.number().min(2).max(32),
});

export const textBoxObjectSchema = commonObjectSchema.extend({
  type: z.literal("text-box"),
  color: z.string(),
  backgroundMode: z.enum(["solid", "gradient"]).default("solid"),
  gradientEndColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#e9efff"),
  gradientAngle: z.number().min(0).max(360).default(135),
  colorTransitionEnabled: z.boolean().default(false),
  colorTransitionEnd: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#9eaeff"),
  colorTransitionDuration: z.number().min(0.2).max(30).default(1.2),
  borderRadius: z.number().min(0).max(200).default(26),
  text: z.string().max(300).default(DEFAULT_TEXT_BOX.text),
  textColor: z.string().max(30).default(DEFAULT_TEXT_BOX.textColor),
  textFontSize: z.number().min(12).max(120).default(DEFAULT_TEXT_BOX.textFontSize),
  textAlign: z.enum(["left", "center", "right"]).default(DEFAULT_TEXT_BOX.textAlign),
  textAnimationId: z.string().default(DEFAULT_TEXT_BOX.textAnimationId),
  textDuration: z.number().min(0.2).max(30).default(DEFAULT_TEXT_BOX.textDuration),
});

export const imageObjectSchema = commonObjectSchema.extend({
  type: z.literal("image"),
  src: z.string().min(1).max(20_000_000),
  name: z.string().max(120).default("Görsel"),
  fit: z.enum(["cover", "contain", "fill"]).default("cover"),
  opacity: z.number().min(0).max(1).default(1),
  borderRadius: z.number().min(0).max(200).default(0),
  brightness: z.number().min(0).max(200).default(100),
  contrast: z.number().min(0).max(200).default(100),
  saturation: z.number().min(0).max(200).default(100),
  blur: z.number().min(0).max(30).default(0),
});

export const audioObjectSchema = commonObjectSchema.extend({
  type: z.literal("audio"),
  src: z.string().min(1).max(20_000_000),
  name: z.string().max(120).default("Ses"),
  volume: z.number().min(0).max(1).default(0.8),
  loop: z.boolean().default(false),
});

const sceneObjectUnionSchema = z.discriminatedUnion("type", [
  textObjectSchema,
  numberObjectSchema,
  chartObjectSchema,
  tableObjectSchema,
  shapeObjectSchema,
  textBoxObjectSchema,
  imageObjectSchema,
  audioObjectSchema,
]).superRefine((object, context) => {
  if (object.x + object.width > 1280) {
    context.addIssue({ code: "custom", path: ["width"], message: "Nesne sahnenin sağ sınırını aşıyor." });
  }
  if (object.y + object.height > 720) {
    context.addIssue({ code: "custom", path: ["height"], message: "Nesne sahnenin alt sınırını aşıyor." });
  }
  if (object.type === "number" && object.width < 100) {
    context.addIssue({ code: "custom", path: ["width"], message: "Sayı alanı en az 100 px genişliğinde olmalı." });
  }
  if (object.type === "chart" && (object.width < 260 || object.height < 220)) {
    context.addIssue({ code: "custom", path: ["width"], message: "Grafiğin okunaklı kalması için en az 260 × 220 px alan ayırın." });
  }
  if (object.type === "chart" && object.chartType === "pie" && object.data.some(item => item.value <= 0)) {
    context.addIssue({ code: "custom", path: ["data"], message: "Pasta grafiği için tüm değerler sıfırdan büyük olmalı." });
  }
  if (object.type === "table") {
    object.rows.forEach((row, index) => {
      if (row.cells.length !== object.headers.length) {
        context.addIssue({ code: "custom", path: ["rows", index, "cells"], message: "Her satırdaki hücre sayısı sütun sayısıyla eşleşmeli." });
      }
    });
    if (object.width < 260 || object.height < 140) {
      context.addIssue({ code: "custom", path: ["width"], message: "Tablonun okunaklı kalması için en az 260 × 140 px alan ayırın." });
    }
    if (object.columnWidths.length > 0) {
      if (object.columnWidths.length !== object.headers.length) {
        context.addIssue({ code: "custom", path: ["columnWidths"], message: "Her sütun için bir genişlik değeri girilmeli." });
      } else {
        const total = object.columnWidths.reduce((sum, width) => sum + width, 0);
        if (Math.abs(total - 100) > 0.5) {
          context.addIssue({ code: "custom", path: ["columnWidths"], message: "Sütun genişliklerinin toplamı %100 olmalı." });
        }
      }
    }
    if (object.columnAlignments.length > 0 && object.columnAlignments.length !== object.headers.length) {
      context.addIssue({ code: "custom", path: ["columnAlignments"], message: "Her sütun için bir hizalama seçilmeli." });
    }
  }
});

function migrateLegacySceneObject(value: unknown) {
  if (!value || typeof value !== "object") return value;
  const candidate = value as Record<string, unknown>;
  if (candidate.type !== "shape" || candidate.shapeKind !== "text-box") return value;
  const rest = { ...candidate };
  delete rest.shapeKind;
  delete rest.strokeWidth;
  return { ...rest, type: "text-box" };
}

export const sceneObjectSchema = z.preprocess(migrateLegacySceneObject, sceneObjectUnionSchema);

export type SceneObject = z.infer<typeof sceneObjectSchema>;
export type TextObject = z.infer<typeof textObjectSchema>;
export type NumberObject = z.infer<typeof numberObjectSchema>;
export type ChartObject = z.infer<typeof chartObjectSchema>;
export type TableObject = z.infer<typeof tableObjectSchema>;
export type ShapeObject = z.infer<typeof shapeObjectSchema>;
export type TextBoxObject = z.infer<typeof textBoxObjectSchema>;
export type ImageObject = z.infer<typeof imageObjectSchema>;
export type AudioObject = z.infer<typeof audioObjectSchema>;

const colorHexSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Renk kodu #RRGGBB biçiminde olmalı.");

export const DEFAULT_SCENE_BACKGROUND = { type: "gradient", color: "#f8f9ff", endColor: "#eaf3ff", angle: 135 } as const;
export const DEFAULT_SCENE_TRANSITION = { type: "none", duration: 0.6 } as const;

export const sceneBackgroundTypeSchema = z.enum(["solid", "gradient"]);
export const sceneTransitionTypeSchema = z.enum(["none", "fade", "slide-left", "slide-up"]);
export const sceneTransitionSchema = z.object({
  type: sceneTransitionTypeSchema.default(DEFAULT_SCENE_TRANSITION.type),
  duration: z.number().min(0.2).max(2).default(DEFAULT_SCENE_TRANSITION.duration),
});

export const sceneSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(40),
  width: z.literal(1280),
  height: z.literal(720),
  objects: z.array(sceneObjectSchema),
  backgroundType: sceneBackgroundTypeSchema.default(DEFAULT_SCENE_BACKGROUND.type),
  backgroundColor: colorHexSchema.default(DEFAULT_SCENE_BACKGROUND.color),
  backgroundEndColor: colorHexSchema.default(DEFAULT_SCENE_BACKGROUND.endColor),
  backgroundAngle: z.number().min(0).max(360).default(DEFAULT_SCENE_BACKGROUND.angle),
  transition: sceneTransitionSchema.default({ ...DEFAULT_SCENE_TRANSITION }),
});

export type Scene = z.infer<typeof sceneSchema>;
export type SceneTransitionType = z.infer<typeof sceneTransitionTypeSchema>;
export type SceneTransition = z.infer<typeof sceneTransitionSchema>;
export type SceneBackgroundType = z.infer<typeof sceneBackgroundTypeSchema>;

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  fps: z.number().int().positive(),
  scenes: z.array(sceneSchema).min(1),
}).superRefine((project, context) => {
  const seenIds = new Set<string>();
  project.scenes.forEach((scene, sceneIndex) => {
    if (seenIds.has(scene.id)) {
      context.addIssue({ code: "custom", path: ["scenes", sceneIndex, "id"], message: "Sahne kimlikleri benzersiz olmalı." });
    }
    seenIds.add(scene.id);
    scene.objects.forEach((object, objectIndex) => {
      if (seenIds.has(object.id)) {
        context.addIssue({ code: "custom", path: ["scenes", sceneIndex, "objects", objectIndex, "id"], message: "Nesne kimlikleri proje genelinde benzersiz olmalı." });
      }
      seenIds.add(object.id);
    });
  });
});

export type Project = z.infer<typeof projectSchema>;
