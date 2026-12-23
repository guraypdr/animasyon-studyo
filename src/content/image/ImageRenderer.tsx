import type { CSSProperties } from "react";
import type { ImageObject } from "../../schemas/project";

export function ImageRenderer({
  object,
  style,
}: {
  object: ImageObject;
  style: CSSProperties;
}) {
  return (
    <div style={{ ...style, opacity: (style.opacity as number | undefined) ?? 1, borderRadius: object.borderRadius, overflow: "hidden" }}>
      <img
        src={object.src}
        alt={object.name}
        draggable={false}
        style={{
          display: "block",
          width: "100%",
          height: "100%",
          objectFit: object.fit,
          objectPosition: "center",
          opacity: object.opacity,
          filter: `brightness(${object.brightness}%) contrast(${object.contrast}%) saturate(${object.saturation}%) blur(${object.blur}px)`,
          userSelect: "none",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
