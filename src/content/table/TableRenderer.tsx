import type { CSSProperties } from "react";
import type { AnimationVisual } from "../../animations/types";
import type { TableObject } from "../../schemas/project";
import { getContrastText } from "../chart/palette";
import { getColumnAlignments, getColumnWidths } from "./layout";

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
  const headerText = getContrastText(object.headerColor);
  const striped = object.striped !== false;
  const columnsMode = object.animationId === "table-columns";
  const rowsMode = object.animationId === "table-rows";
  const columnReveal = (columnIndex: number) => columnsMode ? clamp(progress * object.headers.length - columnIndex) : 1;
  const rowReveal = (rowIndex: number) => rowsMode ? clamp(progress * object.rows.length - rowIndex) : 1;

  return (
    <div style={{ ...style, padding: 18, borderRadius: 16, background: object.backgroundColor, boxShadow: "0 18px 50px #25365d14", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: Math.min(22, object.fontSize + 4), fontWeight: 700, color: object.color, flex: "0 0 auto" }}>{object.title}</div>
      <table role="table" aria-label={object.title} style={{ borderCollapse: "separate", borderSpacing: 0, tableLayout: "fixed", width: "100%", height: "100%", color: object.color, fontSize: object.fontSize, overflow: "hidden", borderRadius: 8 }}>
        <colgroup>{widths.map((width, index) => <col key={`col-${index}`} style={{ width: `${width}%` }} />)}</colgroup>
        <thead>
          <tr>{object.headers.map((header, index) => {
            const reveal = columnReveal(index);
            return <th key={`${header}-${index}`} style={{ background: object.headerColor, color: headerText, fontWeight: 700, padding: "9px 10px", textAlign: alignments[index], overflowWrap: "anywhere", borderRight: index === object.headers.length - 1 ? undefined : "1px solid #ffffff30", opacity: reveal, transform: `translateX(${(1 - reveal) * 10}px)` }}>{header}</th>;
          })}</tr>
        </thead>
        <tbody>
          {object.rows.map((row, rowIndex) => {
            const reveal = rowReveal(rowIndex);
            return <tr key={row.id} style={{ opacity: reveal, transform: rowsMode ? `translateY(${(1 - reveal) * 6}px)` : undefined }}>
              {row.cells.map((cell, cellIndex) => {
                const cellReveal = columnReveal(cellIndex);
                return <td key={`${row.id}-${cellIndex}`} style={{ background: rowIndex % 2 === 0 || !striped ? "#fff" : "#f6f8fc", padding: "8px 10px", textAlign: alignments[cellIndex], borderBottom: "1px solid #e8ebf2", borderRight: cellIndex === row.cells.length - 1 ? undefined : "1px solid #edf0f5", overflowWrap: "anywhere", verticalAlign: "middle", opacity: cellReveal, transform: columnsMode ? `translateX(${(1 - cellReveal) * 10}px)` : undefined }}>{cell}</td>;
              })}
            </tr>;
          })}
        </tbody>
      </table>
    </div>
  );
}
