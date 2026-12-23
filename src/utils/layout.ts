export function fitTextSize(content: string, requestedSize: number, width: number, height: number) {
  for (let size = requestedSize; size >= 12; size -= 1) {
    const charactersPerLine = Math.max(1, width / (size * 0.56));
    const lineCount = content.split("\n").reduce((total, line) => total + Math.max(1, Math.ceil(line.length / charactersPerLine)), 0);
    if (lineCount * size * 1.12 <= height) return size;
  }
  return 12;
}

export function fitSingleLineSize(requestedSize: number, width: number, contentLength: number) {
  return Math.max(8, Math.min(requestedSize, Math.floor((width - 24) / Math.max(1, contentLength * 0.62))));
}

export function isInsideScene(x: number, y: number, width: number, height: number) {
  return x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= 1280 && y + height <= 720;
}
