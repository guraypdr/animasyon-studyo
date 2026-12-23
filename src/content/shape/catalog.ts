export const shapeKindCatalog = [
  { id: "circle", label: "Daire", group: "solid" },
  { id: "rounded-rectangle", label: "Yuvarlatılmış dikdörtgen", group: "solid" },
  { id: "triangle", label: "Üçgen", group: "solid" },
  { id: "hexagon", label: "Altıgen", group: "solid" },
  { id: "star", label: "Yıldız", group: "solid" },
  { id: "heart", label: "Kalp", group: "solid" },
  { id: "lightning", label: "Şimşek", group: "solid" },
  { id: "line", label: "Çizgi", group: "stroke" },
  { id: "arrow", label: "Ok", group: "stroke" },
  { id: "check", label: "Onay işareti", group: "stroke" },
  { id: "cross", label: "Çarpı", group: "stroke" },
  { id: "plus", label: "Artı", group: "stroke" },
  { id: "lightbulb", label: "Ampul", group: "stroke" },
  { id: "book", label: "Kitap", group: "stroke" },
  { id: "trophy", label: "Kupa", group: "stroke" },
  { id: "target", label: "Hedef", group: "stroke" },
  { id: "info", label: "Bilgi", group: "stroke" },
  { id: "flag", label: "Bayrak", group: "stroke" },
  { id: "clock", label: "Saat", group: "stroke" },
] as const;

export type ShapeKind = (typeof shapeKindCatalog)[number]["id"];
export type ShapeGroup = (typeof shapeKindCatalog)[number]["group"];
export type SolidShapeKind = Extract<(typeof shapeKindCatalog)[number], { group: "solid" }>["id"];
export type StrokeShapeKind = Extract<(typeof shapeKindCatalog)[number], { group: "stroke" }>["id"];

export const shapeKindIds = shapeKindCatalog.map(item => item.id) as [ShapeKind, ...ShapeKind[]];

export function getShapeLabel(kind: ShapeKind) {
  return shapeKindCatalog.find(item => item.id === kind)?.label ?? "Şekil";
}

export function isStrokeShape(kind: ShapeKind): kind is StrokeShapeKind {
  return shapeKindCatalog.find(item => item.id === kind)?.group === "stroke";
}
