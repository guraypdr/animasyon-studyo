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
  const columnsMode = object.animationId === "table-columns";
  const rowsMode = object.animationId === "table-rows";
  const cellsMode = object.animationId === "table-cells";
  const headerFirstMode = object.animationId === "table-header-first";
  const columnsWaveMode = object.animationId === "table-columns-wave";
  const columnReveal = (columnIndex: number) => {
    if (columnsMode) return clamp(progress * object.headers.length - columnIndex);
    if (columnsWaveMode) return clamp(progress * (object.headers.length + 1) - columnIndex * 0.55);
    if (cellsMode) return clamp(progress * (object.headers.length + object.rows.length) - columnIndex);
    return 1;
  };
  const headerReveal = headerFirstMode ? clamp(progress / 0.28) : 1;
  const rowReveal = (rowIndex: number) => {
    if (headerFirstMode) return clamp((progress - 0.28) / 0.72 * object.rows.length - rowIndex);
    if (rowsMode) return clamp(progress * object.rows.length - rowIndex);
    if (cellsMode) return clamp(progress * (object.headers.length + object.rows.length) - (rowIndex + 1));
    return 1;
  };

  return (
    <div style={{ ...style, padding: 14, borderRadius: 16, background: object.backgroundColor, boxShadow: "0 18px 50px #25365d14", display: "flex", flexDirection: "column", gap: 8, isolation: "isolate" }}>
      <div style={{ fontSize: Math.min(22, fittedFontSize + 4), lineHeight: 1.15, fontWeight: 700, color: object.color, flex: "0 0 auto" }}>{object.title}</div>
      <table role="table" aria-label={object.title} style={{ borderCollapse: "collapse", tableLayout: "fixed", width: "100%", height: "auto", flex: "1 1 0", minHeight: 0, color: object.color, fontSize: fittedFontSize, lineHeight: 1.2, overflow: "hidden", borderRadius: 8, background: "#fff" }}>
        <colgroup>{widths.map((width, index) => <col key={`col-${index}`} style={{ width: `${width}%` }} />)}</colgroup>
        <thead>
          <tr>{object.headers.map((header, index) => {
            const reveal = columnReveal(index);
            const headerCellReveal = cellsMode || headerFirstMode ? headerReveal : reveal;
            return <th key={`${header}-${index}`} style={{ background: object.headerColor, color: headerText, fontWeight: 700, padding: cellPadding, lineHeight: 1.2, textAlign: alignments[index], overflowWrap: "anywhere", borderRight: index === object.headers.length - 1 ? undefined : "1px solid #ffffff30", opacity: clamp(headerCellReveal), transform: `translateX(${(1 - headerCellReveal) * 10}px)` }}>{header}</th>;
          })}</tr>
        </thead>
        <tbody>
          {object.rows.map((row, rowIndex) => {
            const reveal = rowReveal(rowIndex);
            return <tr key={row.id} style={{ opacity: reveal, transform: rowsMode ? `translateY(${(1 - reveal) * 6}px)` : undefined }}>
              {row.cells.map((cell, cellIndex) => {
                const cellProgress = cellsMode
                  ? clamp(progress * (object.rows.length * object.headers.length) - (rowIndex * object.headers.length + cellIndex))
                  : columnReveal(cellIndex);
                return <td key={`${row.id}-${cellIndex}`} style={{ background: rowIndex % 2 === 0 || !striped ? "#fff" : "#f6f8fc", padding: cellPadding, lineHeight: 1.2, textAlign: alignments[cellIndex], borderBottom: "1px solid #e8ebf2", borderRight: cellIndex === row.cells.length - 1 ? undefined : "1px solid #edf0f5", overflowWrap: "anywhere", verticalAlign: "middle", opacity: clamp(Math.min(reveal, cellProgress)), transform: columnsMode || columnsWaveMode ? `translateX(${(1 - cellProgress) * 10}px)` : undefined }}>{cell}</td>;
              })}
            </tr>;
          })}
        </tbody>
      </table>
    </div>
  );
}
