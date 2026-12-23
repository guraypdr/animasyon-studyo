import type { CSSProperties } from "react";
import type { AnimationVisual } from "../../animations/types";
import type { TableObject } from "../../schemas/project";
import { getContrastText } from "../chart/palette";
import { getColumnAlignments, getColumnWidths, getFittedTableFontSize } from "./layout";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function TableRenderer({
  object,
  style,
  progress,
}: {
  object: TableObject;
  style: CSSProperties;
  progress: number;
  visual: AnimationVisual;
}) {
  const widths = getColumnWidths(object.columnWidths, object.headers.length);
  const alignments = getColumnAlignments(object.columnAlignments, object.headers.length);
  const fittedFontSize = getFittedTableFontSize(object.fontSize, object.height, object.rows.length, object.title.length);
  const compact = object.rows.length > 6 || fittedFontSize < 12;
  const cellPadding = compact ? "4px 7px" : "7px 9px";
  const headerText = getContrastText(object.headerColor);
  const striped = object.striped !== false;
  const borderStyle = object.borderStyle ?? "solid";
  const borderColor = object.borderColor ?? "#e8ebf2";
  const borderWidth = object.borderWidth ?? 1;
  const cellBackgroundColor = object.cellBackgroundColor ?? "#ffffff";
  const zebraBackgroundColor = object.zebraBackgroundColor ?? "#f6f8fc";
  const titleAnimationId = object.titleAnimationId ?? "none";
  const headerAnimationId = object.headerAnimationId ?? "none";
  const titleProgress = titleAnimationId === "none" ? 1 : clamp(progress);
  const titleFade = titleAnimationId === "fade" ? titleProgress : 1;
  const titleTranslateX = titleAnimationId === "slide-left"
    ? -36 * (1 - titleProgress)
    : titleAnimationId === "slide-right"
      ? 36 * (1 - titleProgress)
      : 0;
  const titleTranslateY = titleAnimationId === "slide-up"
    ? -18 * (1 - titleProgress)
    : titleAnimationId === "slide-down"
      ? 18 * (1 - titleProgress)
      : 0;
  const titleScale = titleAnimationId === "scale" ? 0.82 + 0.18 * titleProgress : 1;
  const columnsMode = object.animationId === "table-columns";
  const rowsMode = object.animationId === "table-rows";
  const cellsMode = object.animationId === "table-cells";
  const headerFirstMode = object.animationId === "table-header-first";
  const columnsWaveMode = object.animationId === "table-columns-wave";
  const rowCenterExpandMode = object.animationId === "table-row-center-expand";
  const borderDrawMode = object.animationId === "table-border-draw";
  const rowSlideRightMode = object.animationId === "table-row-slide-right";
  const rowSlideLeftMode = object.animationId === "table-row-slide-left";
  const columnsVerticalDownMode = object.animationId === "table-columns-vertical-down";
  const columnsVerticalUpMode = object.animationId === "table-columns-vertical-up";
  const columnReveal = (columnIndex: number) => {
    if (columnsVerticalDownMode) return clamp(progress * (object.headers.length + 1) - columnIndex);
    if (columnsVerticalUpMode) return clamp(progress * (object.headers.length + 1) - (object.headers.length - 1 - columnIndex));
    if (columnsMode) return clamp(progress * object.headers.length - columnIndex);
    if (columnsWaveMode) return clamp(progress * (object.headers.length + 1) - columnIndex * 0.55);
    if (cellsMode) return clamp(progress * (object.headers.length + object.rows.length) - columnIndex);
    return 1;
  };
  const headerReveal = headerFirstMode ? clamp(progress / 0.28) : 1;
  const rowReveal = (rowIndex: number) => {
    if (rowCenterExpandMode || rowSlideRightMode || rowSlideLeftMode) {
      return clamp(progress * (object.rows.length + 1) - rowIndex);
    }
    if (headerFirstMode) return clamp((progress - 0.28) / 0.72 * object.rows.length - rowIndex);
    if (rowsMode) return clamp(progress * object.rows.length - rowIndex);
    if (cellsMode) return clamp(progress * (object.headers.length + object.rows.length) - (rowIndex + 1));
    return 1;
  };

  return (
    <div style={{ ...style, padding: 14, borderRadius: 16, background: object.backgroundColor, boxShadow: "0 18px 50px #25365d14", display: "flex", flexDirection: "column", gap: 8, isolation: "isolate" }}>
      <div style={{ fontSize: Math.min(22, fittedFontSize + 4), lineHeight: 1.15, fontWeight: 700, color: object.color, flex: "0 0 auto", opacity: titleFade, transform: `translate(${titleTranslateX}px, ${titleTranslateY}px) scale(${titleScale})`, transformOrigin: "left center" }}>{object.title}</div>
      <table role="table" aria-label={object.title} style={{ borderCollapse: "collapse", tableLayout: "fixed", width: "100%", height: "auto", flex: "1 1 0", minHeight: 0, color: object.color, fontSize: fittedFontSize, lineHeight: 1.2, overflow: "hidden", borderRadius: 8, background: "#fff" }}>
        <colgroup>{widths.map((width, index) => <col key={`col-${index}`} style={{ width: `${width}%` }} />)}</colgroup>
        <thead>
          <tr>{object.headers.map((header, index) => {
            const reveal = columnReveal(index);
            let separateHeaderReveal = 1;
            if (headerAnimationId === "fade") separateHeaderReveal = clamp(progress);
            if (headerAnimationId === "sequence") separateHeaderReveal = clamp(progress * (object.headers.length + 1) - index);
            if (["slide-left", "slide-right", "slide-up", "slide-down", "scale"].includes(headerAnimationId)) separateHeaderReveal = clamp(progress);
            const headerCellReveal = headerAnimationId === "none"
              ? (cellsMode || headerFirstMode ? headerReveal : reveal)
              : separateHeaderReveal;
            const headerTranslateX = headerAnimationId === "slide-left"
              ? -30 * (1 - separateHeaderReveal)
              : headerAnimationId === "slide-right"
                ? 30 * (1 - separateHeaderReveal)
                : 0;
            const headerTranslateY = headerAnimationId === "slide-up"
              ? -14 * (1 - separateHeaderReveal)
              : headerAnimationId === "slide-down"
                ? 14 * (1 - separateHeaderReveal)
                : 0;
            const headerScale = headerAnimationId === "scale" ? 0.82 + 0.18 * separateHeaderReveal : 1;
            const verticalTransform = headerAnimationId !== "none"
              ? `translate(${headerTranslateX}px, ${headerTranslateY}px) scale(${headerScale})`
              : columnsVerticalDownMode
              ? `translateY(${(1 - reveal) * -160}px)`
              : columnsVerticalUpMode
                ? `translateY(${(1 - reveal) * 160}px)`
                : `translateX(${(1 - headerCellReveal) * 10}px)`;
            const borderOpacity = borderDrawMode ? clamp(progress * (object.headers.length + 1) - index) : 1;
            const headerBorderRight = borderStyle === "none"
              ? undefined
              : `${borderWidth}px ${borderStyle} ${borderOpacity > 0 ? borderColor : "transparent"}`;
            return <th key={`${header}-${index}`} style={{ background: object.headerColor, color: headerText, fontWeight: 700, padding: cellPadding, lineHeight: 1.2, textAlign: alignments[index], overflowWrap: "anywhere", borderRight: index === object.headers.length - 1 ? undefined : headerBorderRight, opacity: clamp(Math.min(headerCellReveal, borderOpacity)), transform: verticalTransform }}>{header}</th>;
          })}</tr>
        </thead>
        <tbody>
          {object.rows.map((row, rowIndex) => {
            const reveal = rowReveal(rowIndex);
            const rowTransform = rowCenterExpandMode
              ? `scaleX(${0.04 + 0.96 * reveal})`
              : rowSlideRightMode
                ? `translateX(${(1 - reveal) * 160}px)`
                : rowSlideLeftMode
                  ? `translateX(${(1 - reveal) * -160}px)`
                  : rowsMode
                    ? `translateY(${(1 - reveal) * 6}px)`
                    : undefined;
            return <tr key={row.id} style={{ opacity: reveal, transform: rowTransform, transformOrigin: rowCenterExpandMode ? "center" : undefined }}>
              {row.cells.map((cell, cellIndex) => {
                const cellProgress = cellsMode
                  ? clamp(progress * (object.rows.length * object.headers.length) - (rowIndex * object.headers.length + cellIndex))
                  : columnReveal(cellIndex);
                const borderOpacity = borderDrawMode
                  ? clamp(progress * (object.rows.length + object.headers.length) - (rowIndex + cellIndex))
                  : 1;
                const verticalTransform = columnsVerticalDownMode
                  ? `translateY(${(1 - cellProgress) * -160}px)`
                  : columnsVerticalUpMode
                    ? `translateY(${(1 - cellProgress) * 160}px)`
                    : columnsMode || columnsWaveMode ? `translateX(${(1 - cellProgress) * 10}px)` : undefined;
                const rowBackground = rowIndex % 2 === 0 || !striped ? cellBackgroundColor : zebraBackgroundColor;
                const borderBottom = borderStyle === "none" ? undefined : `${borderWidth}px ${borderStyle} ${borderOpacity > 0 ? borderColor : "transparent"}`;
                const borderRight = borderStyle === "none" || cellIndex === row.cells.length - 1 ? undefined : `${borderWidth}px ${borderStyle} ${borderOpacity > 0 ? borderColor : "transparent"}`;
                return <td key={`${row.id}-${cellIndex}`} style={{ background: rowBackground, padding: cellPadding, lineHeight: 1.2, textAlign: alignments[cellIndex], borderBottom, borderRight, overflowWrap: "anywhere", verticalAlign: "middle", opacity: clamp(Math.min(reveal, cellProgress, borderOpacity)), transform: verticalTransform }}>{cell}</td>;
              })}
            </tr>;
          })}
        </tbody>
      </table>
    </div>
  );
}
