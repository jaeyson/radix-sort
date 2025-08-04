import { Layout, LayoutProps } from '@motion-canvas/2d';
import { all } from '@motion-canvas/core';

import { Solarized } from '../utilities';
import { MyTxt } from '../utilities_text';

export interface DigitsProps extends LayoutProps {
  num: string;
}

export const DIGIT_COLORMAP = [Solarized.red, Solarized.blue, Solarized.green];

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
        digit.fill(pos == i ? DIGIT_COLORMAP[i] : Solarized.base1, duration),
      ),
    );
  }
  public unhighlight(duration: number = 0) {
    return all(...this.digits.map((digit) => digit.fill(Solarized.text, duration)));
  }
}
