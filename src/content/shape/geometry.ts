import type { StrokeShapeKind } from "./catalog";

export function getStarPath(cx = 100, cy = 100, outerRadius = 88, innerRadius = 38, pointCount = 5) {
  const points: string[] = [];
  for (let index = 0; index < pointCount * 2; index += 1) {
    const radius = index % 2 === 0 ? outerRadius : innerRadius;
    const angle = (-90 + index * 180 / pointCount) * Math.PI / 180;
    points.push(`${(cx + radius * Math.cos(angle)).toFixed(2)} ${(cy + radius * Math.sin(angle)).toFixed(2)}`);
  }
  return `M ${points.join(" L ")} Z`;
}

export const solidShapePaths: Record<"triangle" | "hexagon" | "star" | "heart" | "lightning", string> = {
  triangle: "M 100 22 L 180 174 L 20 174 Z",
  hexagon: "M 100 14 L 174 57 L 174 143 L 100 186 L 26 143 L 26 57 Z",
  star: getStarPath(),
  heart: "M 100 174 C 42 132 18 98 18 66 C 18 40 38 22 62 22 C 80 22 94 33 100 48 C 106 33 120 22 138 22 C 162 22 182 40 182 66 C 182 98 158 132 100 174 Z",
  lightning: "M 114 12 L 44 112 L 92 112 L 82 188 L 156 84 L 108 84 Z",
};

export const strokeShapePaths: Record<StrokeShapeKind, string[]> = {
  line: ["M 24 100 L 176 100"],
  arrow: ["M 28 100 L 166 100", "M 122 56 L 168 100 L 122 144"],
  check: ["M 34 106 L 82 152 L 168 52"],
  cross: ["M 48 48 L 152 152", "M 152 48 L 48 152"],
  plus: ["M 100 36 L 100 164", "M 36 100 L 164 100"],
  lightbulb: [
    "M 100 28 C 68 28 46 54 46 84 C 46 104 58 118 72 130 L 72 142 L 128 142 L 128 130 C 142 118 154 104 154 84 C 154 54 132 28 100 28 Z",
    "M 78 162 L 122 162",
    "M 88 178 L 112 178",
  ],
  book: [
    "M 100 58 C 84 46 62 44 34 50 L 34 156 C 62 150 84 152 100 164 C 116 152 138 150 166 156 L 166 50 C 138 44 116 46 100 58 Z",
    "M 100 58 L 100 164",
  ],
  trophy: [
    "M 66 36 L 134 36 L 130 88 C 126 112 114 128 100 128 C 86 128 74 112 70 88 Z",
    "M 66 52 C 40 52 38 86 68 92",
    "M 134 52 C 160 52 162 86 132 92",
    "M 100 128 L 100 160",
    "M 72 176 L 128 176",
    "M 86 160 L 114 160",
  ],
  target: [
    "M 100 30 A 70 70 0 1 1 99.9 30 Z",
    "M 100 62 A 38 38 0 1 1 99.9 62 Z",
    "M 99 91 L 99 109",
  ],
  info: [
    "M 100 26 A 74 74 0 1 1 99.9 26 Z",
    "M 100 92 L 100 142",
    "M 100 62 L 100 66",
  ],
  flag: [
    "M 54 28 L 54 176",
    "M 54 42 C 86 24 114 60 150 40 L 150 118 C 114 138 86 102 54 120",
  ],
  clock: [
    "M 100 26 A 74 74 0 1 1 99.9 26 Z",
    "M 100 58 L 100 104 L 132 122",
  ],
};
