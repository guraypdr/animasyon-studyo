import { getWordCarouselPosition } from "./reveal";

export function WordCarousel({ content, progress, reverse = false }: { content: string; progress: number; reverse?: boolean }) {
  const words = content.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  const cells = reverse ? [...words].reverse() : words;
  const position = getWordCarouselPosition(words.length, progress);
  const offset = reverse ? position - (words.length - 1) : -position;
  const cellWidth = 100 / words.length;
  return (
    <div style={{ width: "100%", overflow: "hidden" }}>
      <div style={{ display: "flex", width: `${words.length * 100}%`, transform: `translateX(${(offset * cellWidth).toFixed(4)}%)` }}>
        {cells.map((word, index) => (
          <div key={`${word}-${index}`} style={{ flex: `0 0 ${cellWidth}%`, minWidth: 0 }}>{word}</div>
        ))}
      </div>
    </div>
  );
}
