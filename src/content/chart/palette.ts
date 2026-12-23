function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const full = normalized.length === 3 ? normalized.split("").map(char => char + char).join("") : normalized.padEnd(6, "0").slice(0, 6);
  const value = Number.parseInt(full, 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function rgbToHsl(r: number, g: number, b: number) {
  const red = r / 255, green = g / 255, blue = b / 255;
  const max = Math.max(red, green, blue), min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: lightness };
  const delta = max - min;
  const saturation = lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue = 0;
  if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  return { h: hue * 60, s: saturation, l: lightness };
}

function hslToHex(h: number, s: number, l: number) {
  const hue = ((h % 360) + 360) % 360 / 360;
  const sat = Math.max(0, Math.min(1, s));
  const light = Math.max(0, Math.min(1, l));
  const channel = (offset: number) => {
    const t = ((hue + offset) % 1 + 1) % 1;
    const q = light < 0.5 ? light * (1 + sat) : light + sat - light * sat;
    const p = 2 * light - q;
    const value = t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
    return Math.round(value * 255).toString(16).padStart(2, "0");
  };
  return `#${channel(1 / 3)}${channel(0)}${channel(-1 / 3)}`;
}

export function getContrastText(baseHex: string) {
  const { r, g, b } = hexToRgb(baseHex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#17233d" : "#ffffff";
}

export function getPieColors(baseHex: string, count: number) {
  if (count <= 0) return [];
  const { r, g, b } = hexToRgb(baseHex);
  const base = rgbToHsl(r, g, b);
  const saturation = Math.max(base.s, 0.56);
  return Array.from({ length: count }, (_, index) => {
    if (index === 0) return hslToHex(base.h, saturation, Math.min(0.6, Math.max(0.42, base.l)));
    const hue = base.h + index * (360 / count);
    const lightness = index % 2 === 0 ? 0.6 : 0.5;
    return hslToHex(hue, saturation, lightness);
  });
}
