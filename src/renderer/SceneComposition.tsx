import type { CSSProperties } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { getAnimation } from "../animations/registry";
import type { Scene, SceneObject } from "../schemas/project";
import { ColumnChartRenderer } from "../content/chart/ColumnChartRenderer";
import { NumberRenderer } from "../content/number/NumberRenderer";
import { TextRenderer } from "../content/text/TextRenderer";
import { TableRenderer } from "../content/table/TableRenderer";
import { ShapeRenderer } from "../content/shape/ShapeRenderer";
import { TextBoxRenderer } from "../content/textBox/TextBoxRenderer";
import { LineChartRenderer } from "../content/chart/LineChartRenderer";
import { AreaChartRenderer } from "../content/chart/AreaChartRenderer";
import { HorizontalBarChartRenderer } from "../content/chart/HorizontalBarChartRenderer";
import { PieChartRenderer } from "../content/chart/PieChartRenderer";
import { shouldHideBeforeAnimation } from "../animations/visibility";
import { isTextBoxObject } from "../animations/timing";
import { getSceneBackgroundStyle, getSceneWatermarkColor } from "./sceneBackground";
import { evaluateExit, getExitState } from "../animations/exit";
import { applyEasing } from "../animations/createAnimation";
import { ImageRenderer } from "../content/image/ImageRenderer";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

function AnimatedObject({ object, localFrame }: { object: SceneObject; localFrame?: number }) {
  const currentFrame = useCurrentFrame();
  const frame = localFrame ?? currentFrame;
  const { fps } = useVideoConfig();
  const start = object.delay * fps;
  const duration = Math.max(1, object.duration * fps);
  const textDuration = isTextBoxObject(object) ? Math.max(1, object.textDuration * fps) : 0;
  if (shouldHideBeforeAnimation(frame, start, object.preAnimationVisibility)) return null;
  const exitState = getExitState(object, frame, fps);
  if (!exitState.visible) return null;
  const progress = applyEasing(clamp((frame - start) / duration), object.easingType);
  const textProgress = textDuration > 0
    ? (frame < start + duration ? null : applyEasing(clamp((frame - start - duration) / textDuration), object.easingType))
    : undefined;
  const colorTransitionProgress = object.type === "text-box"
    ? applyEasing(clamp((frame - start) / Math.max(1, object.colorTransitionDuration * fps)), object.easingType)
    : 0;
  const animation = getAnimation(object.animationId);
  const visual = animation?.evaluate(progress) ?? { opacity: progress };
  const exitVisual = exitState.started ? evaluateExit(object, exitState.progress) : {};
  const translateX = (visual.translateX ?? 0) + (exitVisual.translateX ?? 0);
  const translateY = (visual.translateY ?? 0) + (exitVisual.translateY ?? 0);
  const scale = (visual.scale ?? 1) * (exitVisual.scale ?? 1);
  const opacity = (visual.opacity ?? 1) * (exitVisual.opacity ?? 1);
  const transform = `perspective(800px) translate(${translateX}px, ${translateY}px) scale(${scale}) scaleX(${visual.scaleX ?? 1}) scaleY(${visual.scaleY ?? 1}) rotate(${visual.rotation ?? 0}deg) rotateX(${visual.rotationX ?? 0}deg) rotateY(${visual.rotationY ?? 0}deg)`;
  const style: CSSProperties = {
    position: "absolute",
    left: object.x,
    top: object.y,
    width: object.width,
    height: object.height,
    opacity,
    transform,
    transformOrigin: "center",
    clipPath: visual.clip,
    filter: [
      visual.blur ? `blur(${visual.blur}px)` : null,
      visual.brightness ? `brightness(${visual.brightness})` : null,
      visual.contrast ? `contrast(${visual.contrast})` : null,
    ].filter(Boolean).join(" ") || undefined,
    overflow: "hidden",
    color: object.type === "chart"
      ? "#17233d"
      : "color" in object
        ? object.color
        : "#17233d",
    boxSizing: "border-box",
  };

  const shared = { style, progress, visual };
  if (object.type === "audio") return null;
  if (object.type === "text") return <TextRenderer object={object} {...shared} />;
  if (object.type === "image") return <ImageRenderer object={object} style={style} />;
  if (object.type === "number") return <NumberRenderer object={object} {...shared} />;
  if (object.type === "table") return <TableRenderer object={object} {...shared} />;
  if (object.type === "text-box") return <TextBoxRenderer object={object} style={style} progress={progress} visual={visual} textProgress={textProgress ?? null} colorTransitionProgress={colorTransitionProgress} />;
  if (object.type === "shape") return <ShapeRenderer object={object} {...shared} />;
  if (object.chartType === "line") return <LineChartRenderer object={object} {...shared} />;
  if (object.chartType === "area") return <AreaChartRenderer object={object} {...shared} />;
  if (object.chartType === "horizontal-bar") return <HorizontalBarChartRenderer object={object} {...shared} />;
  if (object.chartType === "pie") return <PieChartRenderer object={object} {...shared} />;
  return <ColumnChartRenderer object={object} style={style} progress={visual.revealed ?? progress} />;
}

export function SceneComposition({ scene, localFrame }: { scene: Scene; localFrame?: number }) {
  return (
    <div style={{ width: 1280, height: 720, position: "relative", overflow: "hidden", ...getSceneBackgroundStyle(scene), fontFamily: "Inter, Arial, sans-serif" }}>
      {scene.objects.map(object => <AnimatedObject key={object.id} object={object} localFrame={localFrame} />)}
      <div style={{ position: "absolute", right: 38, bottom: 30, color: getSceneWatermarkColor(scene), fontSize: 14, letterSpacing: 2 }}>STÜDYO / 01</div>
    </div>
  );
}
