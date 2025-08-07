import { Layout, LayoutProps } from '@motion-canvas/2d';
import { all } from '@motion-canvas/core';
import chroma from 'chroma-js';

import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

export interface DigitsProps extends LayoutProps {
  num: string;
}
//
// Blend using alpha compositing
function blendOverlay(bg, fg, alpha): string {
  const bgRgb = chroma(bg).rgb();
  const fgRgb = chroma(fg).rgb();

  const blendedRgb = fgRgb.map((fgChannel, i) =>
    Math.round(fgChannel * alpha + bgRgb[i] * (1 - alpha)),
  );

  return chroma(blendedRgb).hex();
}

export const DIGIT_COLORMAP = [Solarized.magenta, Solarized.blue, Solarized.orange];
export const UNHIGHLIGHTED = blendOverlay(Solarized.background, Solarized.base1, 0.7);

export class Digits extends Layout {
  digits: MyTxt[] = [];
  public constructor(props?: DigitsProps) {
    super({ ...props });
    for (let i = 0; i < props.num.length; i++) {
      const digit = (<MyTxt text={`${props.num[i]}`} fontSize={64} />) as MyTxt;
      this.digits.push(digit);
      this.add(digit);
    }
    this.digits.reverse();
  }

  public highlight(pos: number, duration: number = 0) {
    return all(
      ...this.digits.map((digit, i) =>
        digit.fill(pos == i ? DIGIT_COLORMAP[i] : UNHIGHLIGHTED, duration),
      ),
    );
  }
  public unhighlight(duration: number = 0) {
    return all(...this.digits.map((digit) => digit.fill(Solarized.text, duration)));
  }
}
