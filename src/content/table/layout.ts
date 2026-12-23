export type ColumnAlignment = "left" | "center" | "right";

export const MIN_COLUMN_WIDTH = 10;

export function getFittedTableFontSize(
  requestedSize: number,
  height: number,
  rowCount: number,
  titleLength: number,
) {
  const titleHeight = titleLength > 0 ? 24 : 0;
  const availableHeight = Math.max(60, height - 28 - titleHeight - 8);
  const headerAndRows = Math.max(1, rowCount + 1);
  const fittedByHeight = Math.floor((availableHeight - headerAndRows * 8) / (headerAndRows * 1.2));
  return Math.max(8, Math.min(requestedSize, fittedByHeight));
}

export function getColumnWidths(widths: number[], count: number): number[] {
  if (count <= 0) return [];
  if (widths.length === count) {
    const total = widths.reduce((sum, width) => sum + width, 0);
    if (total > 0) return widths.map(width => width / total * 100);
  }
  return Array.from({ length: count }, () => 100 / count);
}

export function getColumnAlignments(alignments: ColumnAlignment[], count: number): ColumnAlignment[] {
  return Array.from({ length: count }, (_, index) => alignments[index] ?? "left");
}

export function resizeColumnWidths(widths: number[], count: number, index: number, value: number): number[] {
  const current = getColumnWidths(widths, count);
  if (index < 0 || index >= count || count < 2) return current;
  const maxWidth = 100 - MIN_COLUMN_WIDTH * (count - 1);
  const target = Math.min(maxWidth, Math.max(MIN_COLUMN_WIDTH, Number.isFinite(value) ? value : current[index]!));
  const others = current.map((_, itemIndex) => itemIndex).filter(itemIndex => itemIndex !== index);
  let budget = 100 - target;
  let flexible = [...others];
  const result = new Array<number>(count).fill(0);
  result[index] = target;
  while (flexible.length > 0) {
    const totalWeight = flexible.reduce((sum, itemIndex) => sum + current[itemIndex]!, 0);
    const shares = flexible.map(itemIndex => totalWeight > 0 ? budget * current[itemIndex]! / totalWeight : budget / flexible.length);
    const clampedIndex = shares.findIndex(share => share < MIN_COLUMN_WIDTH - 1e-9);
    if (clampedIndex === -1) {
      flexible.forEach((itemIndex, position) => { result[itemIndex] = shares[position]!; });
      break;
    }
    const fixedIndex = flexible[clampedIndex]!;
    result[fixedIndex] = MIN_COLUMN_WIDTH;
    budget -= MIN_COLUMN_WIDTH;
    flexible = flexible.filter(itemIndex => itemIndex !== fixedIndex);
  }
  return result;
}

export function addColumnWidths(widths: number[], count: number): number[] {
  if (widths.length !== count || count === 0) return [];
  const current = getColumnWidths(widths, count);
  const scale = count / (count + 1);
  return [...current.map(width => width * scale), 100 / (count + 1)];
}

export function removeColumnWidths(widths: number[], count: number, index: number): number[] {
  if (widths.length !== count) return [];
  const remaining = widths.filter((_, itemIndex) => itemIndex !== index);
  if (remaining.length === 0) return [];
  const total = remaining.reduce((sum, width) => sum + width, 0);
  return remaining.map(width => width / total * 100);
}
