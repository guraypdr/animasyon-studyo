import { fitTextSize } from "../../utils/layout";
import { getWordCarouselFitContent, isWordCarouselAnimation } from "../text/reveal";

export function getTextBoxTextLayout(text: string, animationId: string, fontSize: number, width: number, height: number) {
  const padX = Math.min(28, Math.max(10, width * 0.06));
  const padY = Math.min(22, Math.max(8, height * 0.1));
  const fitContent = isWordCarouselAnimation(animationId) ? getWordCarouselFitContent(text) : text;
  const fittedSize = fitTextSize(fitContent, fontSize, Math.max(1, width - padX * 2), Math.max(1, height - padY * 2));
  return { padX, padY, fittedSize };
}
