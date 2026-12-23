import type { CSSProperties } from "react";
import type { AnimationVisual } from "../../animations/types";
import type { NumberObject } from "../../schemas/project";
import { fitSingleLineSize } from "../../utils/layout";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function NumberRenderer({
  object,
  style,
  progress,
  visual,
}: {
  object: NumberObject;
  style: CSSProperties;
  progress: number;
  visual: AnimationVisual;
}) {
  const eased = visual.revealed ?? progress;
  const value = object.animationId === "number-count-down"
    ? object.to + (object.from - object.to) * eased
    : object.from + (object.to - object.from) * eased;
  const formatted = new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: object.decimals,
    maximumFractionDigits: object.decimals,
    useGrouping: object.thousandsSeparator,
  }).format(value);
  const isBar = object.animationId === "number-bar";
  const isRing = object.animationId === "number-ring";
  const largestValue = Math.max(
    new Intl.NumberFormat("tr-TR", { maximumFractionDigits: object.decimals, useGrouping: object.thousandsSeparator }).format(object.from).length,
    new Intl.NumberFormat("tr-TR", { maximumFractionDigits: object.decimals, useGrouping: object.thousandsSeparator }).format(object.to).length,
  ) + object.suffix.length;
  const fittedFontSize = fitSingleLineSize(object.fontSize, object.width, largestValue);
  const numberDisplay = object.animationId === "number-digits"
    ? Array.from(`${formatted}${object.suffix}`).map((character, index, characters) => {
      const digitProgress = clamp(progress * characters.length - index);
      return <span key={`${index}-${character}`} style={{ opacity: digitProgress, display: "inline-block", transform: `translateY(${(1 - digitProgress) * 8}px)` }}>{character}</span>;
    })
    : <>{formatted}{object.suffix}</>;

  return (
    <div style={{ ...style, fontFamily: object.fontFamily, fontSize: fittedFontSize, fontWeight: 750, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", whiteSpace: "nowrap", textShadow: "0 2px 12px #17233d12" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        {isRing && <div style={{ width: 92, height: 92, borderRadius: "50%", background: `conic-gradient(${object.color} ${eased * 360}deg, #e8ecf5 0deg)`, display: "grid", placeItems: "center" }}><div style={{ width: 68, height: 68, borderRadius: "50%", background: "white" }} /></div>}
        <span>{numberDisplay}</span>
      </div>
      {isBar && <div style={{ width: "72%", height: 12, background: "#e8ecf5", borderRadius: 9, marginTop: 14 }}><div style={{ width: `${eased * 100}%`, height: "100%", background: object.color, borderRadius: 9 }} /></div>}
    </div>
  );
}
